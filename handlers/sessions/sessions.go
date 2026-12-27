package sessions

import (
	"app/handlers/teamjoins"
	"app/internal/identity"
	"app/models"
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
		return web.RedirectRoute("invitations.show", "token", token)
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
