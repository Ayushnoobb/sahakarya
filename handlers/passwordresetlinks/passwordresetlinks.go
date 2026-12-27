package passwordresetlinks

import (
	"context"

	"app/mails"
	"app/models"
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/mail"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type ForgotPassword struct {
	Email string `json:"email" transform:"lowercase"`
}

func (f *ForgotPassword) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)))
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Passwords/Forgot")
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[ForgotPassword]()
	if err != nil {
		return web.Fail(err)
	}
	err = auth.SendResetLinkWith(r, input.Email, func(ctx context.Context, user *models.User, link string) error {
		return mail.To(mail.Addr(user.Email, user.Name)).Queue(ctx, mails.PasswordReset{Name: user.Name, URL: link, Minutes: 60})
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "If that email has an account, we’ve sent it a reset link.")
	return web.RedirectRoute("password.request")
}
