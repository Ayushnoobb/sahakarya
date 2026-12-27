package teaminvitations

import (
	"app/actions"
	"app/mails"
	"app/models"
	"context"
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"net/http"
	"time"
)

type NewInvitation struct {
	Email string `json:"email" transform:"lowercase"`
	Role  string `json:"role"`
}

func (f *NewInvitation) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Role, rule.In(models.TeamAdmin, models.TeamMember, models.TeamGuest)),
	)
}

func Store(r *web.Request) *web.Response {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return web.Fail(err)
	}
	membership, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", models.CurrentUser(r).ID).First(r)
	if err != nil && !db.IsNotFound(err) {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.InviteToTeam(&team, &membership)); err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewInvitation]()
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := model.Query[models.Team]().WhereEq("id", team.ID).LockForUpdate().First(ctx); err != nil {
			return err
		}
		user, err := model.Query[models.User]().WhereEq("email", input.Email).First(ctx)
		if err != nil && !db.IsNotFound(err) {
			return err
		}
		if err == nil {
			member, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", user.ID).Exists(ctx)
			if err != nil {
				return err
			}
			if member {
				var invalid validation.Errors
				invalid.Add("email", "This person is already a team member.")
				return &web.InputError{Fields: invalid}
			}
		}
		invitation, err := model.Query[models.TeamInvitation]().WhereEq("team_id", team.ID).WhereEq("email", input.Email).First(ctx)
		if err != nil && !db.IsNotFound(err) {
			return err
		}
		role := input.Role
		if role == "" {
			role = invitation.Role
		}
		if role == "" {
			role = models.TeamMember
		}
		if role == models.TeamAdmin && team.OwnerID != models.CurrentUser(r).ID {
			return &web.Error{Status: http.StatusForbidden}
		}
		token, digest := actions.NewInvitationToken()
		invitation.TeamID, invitation.Email, invitation.TokenHash = team.ID, input.Email, digest
		invitation.Role = role
		invitation.ExpiresAt, invitation.AcceptedAt = date.Now(ctx).Add(7*24*time.Hour), nil
		if invitation.ID == 0 {
			err = model.Create(ctx, &invitation)
		} else {
			err = model.Save(ctx, &invitation)
		}
		if err != nil {
			return err
		}
		link, err := urls.Route(r, "invitations.show", "token", token)
		if err != nil {
			return err
		}
		scope, err := actions.TeamScope(ctx, team)
		if err != nil {
			return err
		}
		return mail.To(mail.Addr(input.Email)).Queue(ctx, mails.TeamInvitation{TeamName: team.Name, InviterName: models.CurrentUser(r).Name, URL: link, Scope: scope})
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Invitation queued. Sending again replaces the previous link.")
	return web.RedirectRoute("dashboard")
}

func Show(r *web.Request) *web.Response {
	token := r.PathValue("token")
	invitation, err := actions.FindInvitation(r, token)
	if err != nil {
		return web.Fail(err)
	}
	if invitation.AcceptedAt == nil && !invitation.ExpiresAt.After(date.Now(r)) {
		return inertia.Render("Invitations/Show", inertia.Props{"teamName": invitation.Team.Name, "email": invitation.Email, "token": token, "expired": true, "accepted": false})
	}
	if models.CurrentUser(r) == nil {
		r.Session().Put("pending_invitation", token)
		return web.RedirectRoute("login")
	}
	return inertia.Render("Invitations/Show", inertia.Props{"teamName": invitation.Team.Name, "email": invitation.Email, "token": token, "expired": false, "accepted": invitation.AcceptedAt != nil})
}
