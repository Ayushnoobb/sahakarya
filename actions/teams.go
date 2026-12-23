package actions

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/web"
)

func CreateTeam(ctx context.Context, userID int64, name string) (models.Team, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (models.Team, error) {
		team := models.Team{Name: name, OwnerID: userID, Code: strings.ToUpper(randomToken(10))}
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

func JoinTeam(ctx context.Context, userID int64, code string) (models.Team, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (models.Team, error) {
		team, err := model.Query[models.Team]().WhereEq("code", strings.ToUpper(strings.TrimSpace(code))).LockForUpdate().First(ctx)
		if db.IsNotFound(err) {
			return team, invalidTeamField("code", "This team code is not valid.")
		}
		if err != nil {
			return team, err
		}
		return team, addTeamMember(ctx, team.ID, userID)
	})
}

func FindInvitation(ctx context.Context, token string) (models.TeamInvitation, error) {
	return model.Query[models.TeamInvitation]().WhereEq("token_hash", invitationHash(token)).With("team").First(ctx)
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
		if err := addTeamMember(ctx, team.ID, user.ID); err != nil {
			return team, err
		}
		now := date.Now(ctx)
		invitation.AcceptedAt = &now
		return team, model.Save(ctx, &invitation)
	})
}

func addTeamMember(ctx context.Context, teamID, userID int64) error {
	exists, err := model.Query[models.TeamMembership]().WhereEq("team_id", teamID).WhereEq("user_id", userID).Exists(ctx)
	if err != nil {
		return err
	}
	if !exists {
		if err := model.Create(ctx, &models.TeamMembership{TeamID: teamID, UserID: userID}); err != nil {
			return err
		}
	}
	return JoinGeneralChannel(ctx, teamID, userID)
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
