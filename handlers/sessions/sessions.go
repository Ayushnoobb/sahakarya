package sessions

import (
	"app/actions"
	"app/handlers/teamjoins"
	"app/internal/identity"
	"app/models"
	"errors"
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type LoginInput struct {
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
}

func (f *LoginInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Required),
	)
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[LoginInput]()
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Attempt(r, input.Email, input.Password, false); err != nil {
		return web.Fail(err)
	}
	if token, ok := r.Session().Value[string]("pending_invitation"); ok {
		team, err := actions.AcceptInvitation(r, models.CurrentUser(r), token)
		var refused *web.InputError
		if errors.As(err, &refused) {
			return web.RedirectRoute("invitations.show", "token", token)
		}
		if err != nil {
			return web.Fail(err)
		}
		r.Session().Forget("pending_invitation")
		r.Session().Put("current_team_id", team.ID)
		return web.RedirectRoute("dashboard")
	}
	if code, ok := r.Session().Value[string](teamjoins.PendingCode); ok {
		return web.RedirectRoute("team-joins.show", "code", code)
	}
	if models.CurrentUser(r).WorkspaceMode == identity.OrganizationWorkspace {
		return auth.RedirectIntendedRoute("organizations.index")
	}
	return auth.RedirectIntendedRoute("dashboard")
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}
	inertia.ClearHistory(r)
	return web.RedirectRoute("login")
}
