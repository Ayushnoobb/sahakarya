package actions

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"

	"app/mails"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/web"
)

func CreateTeam(ctx context.Context, userID int64, name string) (models.Team, error) {
	return createTeam(ctx, userID, name, nil)
}

func CreateOrganizationTeam(ctx context.Context, organization models.Organization, name string) (models.Team, error) {
	return createTeam(ctx, organization.OwnerID, name, &organization.ID)
}

func CreateOrganizationBranch(ctx context.Context, organization models.Organization, creatorID int64, name string) error {
	team, err := CreateOrganizationTeam(ctx, organization, name)
	if err != nil || creatorID == organization.OwnerID {
		return err
	}
	return addTeamMember(ctx, team.ID, creatorID, models.TeamMember)
}

func createTeam(ctx context.Context, userID int64, name string, organizationID *int64) (models.Team, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (models.Team, error) {
		if err := checkWorkspaceLimit(ctx, userID, organizationID); err != nil {
			return models.Team{}, err
		}
		team := models.Team{Name: name, OwnerID: userID, OrganizationID: organizationID, Code: strings.ToUpper(randomToken(10))}
		if err := model.Create(ctx, &team); err != nil {
			return team, fmt.Errorf("create team: %w", err)
		}
		err := model.Create(ctx, &models.TeamMembership{TeamID: team.ID, UserID: userID})
		if err != nil {
			return team, err
		}
		return team, JoinGeneralChannel(ctx, team.ID, userID)
	})
}

func TeamScope(ctx context.Context, team models.Team) (mails.Scope, error) {
	scope := mails.Scope{Workspace: team.Name}
	if team.OrganizationID == nil {
		return scope, nil
	}
	organization, err := model.Find[models.Organization](ctx, *team.OrganizationID)
	scope.Organization = organization.Name
	return scope, err
}

func FindTeamByCode(ctx context.Context, code string) (models.Team, error) {
	return model.Query[models.Team]().WhereEq("code", strings.ToUpper(strings.TrimSpace(code))).First(ctx)
}

func JoinTeam(ctx context.Context, userID int64, code string) (models.Team, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (models.Team, error) {
		team, err := model.Query[models.Team]().WhereEq("code", strings.ToUpper(strings.TrimSpace(code))).LockForUpdate().First(ctx)
		if db.IsNotFound(err) {
			return team, invalidTeamField("code", "This team code is not valid.")
		}
		if err != nil {
			return team, err
		}
		return team, addTeamMember(ctx, team.ID, userID, models.TeamMember)
	})
}

func FindInvitation(ctx context.Context, token string) (models.TeamInvitation, error) {
	return model.Query[models.TeamInvitation]().WhereEq("token_hash", invitationHash(token)).With("team").First(ctx)
}

// OpenInvitation reports whether the token still names an invitation that can be accepted.
func OpenInvitation(ctx context.Context, token string) (models.TeamInvitation, bool, error) {
	invitation, err := FindInvitation(ctx, token)
	if db.IsNotFound(err) {
		return invitation, false, nil
	}
	if err != nil {
		return invitation, false, err
	}
	return invitation, invitation.AcceptedAt == nil && invitation.ExpiresAt.After(date.Now(ctx)), nil
}

func AcceptInvitation(ctx context.Context, user *models.User, token string) (models.Team, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (models.Team, error) {
		preview, err := FindInvitation(ctx, token)
		if db.IsNotFound(err) {
			return models.Team{}, invalidTeamField("invitation", "This invitation is not valid. Ask the team owner for a new invitation.")
		}
		if err != nil {
			return models.Team{}, err
		}
		team, err := model.Query[models.Team]().WhereEq("id", preview.TeamID).LockForUpdate().First(ctx)
		if err != nil {
			return team, err
		}
		invitation, err := model.Query[models.TeamInvitation]().WhereEq("token_hash", invitationHash(token)).LockForUpdate().First(ctx)
		if db.IsNotFound(err) {
			return models.Team{}, invalidTeamField("invitation", "This invitation is not valid. Ask the team owner for a new invitation.")
		}
		if err != nil {
			return models.Team{}, err
		}
		if !strings.EqualFold(invitation.Email, user.Email) {
			return models.Team{}, invalidTeamField("email", "Sign in or register with the email address this invitation was sent to.")
		}
		if invitation.AcceptedAt != nil {
			member, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", user.ID).Exists(ctx)
			if err != nil {
				return team, err
			}
			if member {
				return team, nil
			}
			return team, invalidTeamField("invitation", "This invitation has already been used.")
		}
		if !invitation.ExpiresAt.After(date.Now(ctx)) {
			return team, invalidTeamField("invitation", "This invitation has expired. Ask the team owner for a new invitation.")
		}
		if err := addTeamMember(ctx, team.ID, user.ID, invitation.Role); err != nil {
			return team, err
		}
		now := date.Now(ctx)
		invitation.AcceptedAt = &now
		return team, model.Save(ctx, &invitation)
	})
}

func addTeamMember(ctx context.Context, teamID, userID int64, role string) error {
	exists, err := model.Query[models.TeamMembership]().WhereEq("team_id", teamID).WhereEq("user_id", userID).Exists(ctx)
	if err != nil {
		return err
	}
	if !exists {
		if err := CheckTeamSeat(ctx, teamID, userID); err != nil {
			return err
		}
		if err := model.Create(ctx, &models.TeamMembership{TeamID: teamID, UserID: userID, Role: role}); err != nil {
			return err
		}
		if err := notifyOwnerOfNewMember(ctx, teamID, userID); err != nil {
			return err
		}
		if role != models.TeamGuest {
			if err := enrolBranchEmployee(ctx, teamID, userID); err != nil {
				return err
			}
		}
	}
	return JoinGeneralChannel(ctx, teamID, userID)
}

// enrolBranchEmployee makes someone who joins a branch an employee of its organization,
// so the branch's people and the HR roster stay one list.
func enrolBranchEmployee(ctx context.Context, teamID, userID int64) error {
	team, err := model.Find[models.Team](ctx, teamID)
	if err != nil || team.OrganizationID == nil {
		return err
	}
	member, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", *team.OrganizationID).WhereEq("user_id", userID).First(ctx)
	if db.IsNotFound(err) {
		return model.Create(ctx, &models.OrganizationMember{
			OrganizationID: *team.OrganizationID, UserID: userID, Role: models.OrganizationEmployee, Active: true,
		})
	}
	if err != nil || member.Active {
		return err
	}
	member.Active = true
	return model.Save(ctx, &member)
}

func notifyOwnerOfNewMember(ctx context.Context, teamID, userID int64) error {
	team, err := model.Find[models.Team](ctx, teamID)
	if err != nil || team.OwnerID == userID {
		return err
	}
	owner, err := model.Find[models.User](ctx, team.OwnerID)
	if err != nil {
		return err
	}
	member, err := model.Find[models.User](ctx, userID)
	if err != nil {
		return err
	}
	scope, err := TeamScope(ctx, team)
	if err != nil {
		return err
	}
	return MailUser(ctx, owner, mails.MemberJoined(scope, member.Name, member.Email, urls.To(ctx, "/dashboard")))
}

func NewInvitationToken() (string, string) {
	token := randomToken(32)
	return token, invitationHash(token)
}

func randomToken(bytes int) string {
	token := make([]byte, bytes)
	_, _ = rand.Read(token)
	return hex.EncodeToString(token)
}

func invitationHash(token string) string {
	digest := sha256.Sum256([]byte(token))
	return hex.EncodeToString(digest[:])
}

func invalidTeamField(field, message string) error {
	var errors validation.Errors
	errors.Add(field, message)
	return &web.InputError{Fields: errors}
}
