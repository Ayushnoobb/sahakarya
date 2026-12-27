package services

import (
	"app/internal/identity/application"
	"app/internal/identity/infrastructure"
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	Registration         *application.Registration
	NotificationTimezone string
	ContactEmail         string
}

func New(env *config.Env, app *laravel.App) Services {
	return Services{ContactEmail: env.String("CONTACT_EMAIL", env.String("MAIL_FROM_ADDRESS", "hello@example.com")), NotificationTimezone: env.String("NOTIFICATION_TIMEZONE", "Asia/Kathmandu"), Registration: application.NewRegistration(&infrastructure.UserRepository{}, infrastructure.PasswordHasher{})}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
