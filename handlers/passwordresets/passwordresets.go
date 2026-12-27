package passwordresets

import (
	"app/models"
	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewPassword struct {
	Token    string `json:"token"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
}

func (f *NewPassword) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Token, rule.Required),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
	)
}

func Create(r *web.Request) *web.Response {
	token, email := r.PathValue("token"), r.URL.Query().Get("email")
	user, err := auth.ValidateResetToken[models.User](r, email, token)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("Passwords/Reset", inertia.Props{"token": token, "email": email, "expired": user == nil})
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[NewPassword]()
	if err != nil {
		return web.Fail(err)
	}
	user, err := auth.ResetPassword[models.User](r, input.Email, input.Token, input.Password)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Login(r, user, false); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Your password has been reset.")
	return web.RedirectRoute("dashboard")
}
