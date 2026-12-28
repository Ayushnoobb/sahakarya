package services

import (
	"app/internal/identity/application"
	"app/internal/identity/infrastructure"
	"context"
	"slices"
	"strconv"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	SuperAdminUserIDs    []int64
	Registration         *application.Registration
	NotificationTimezone string
	ContactEmail         string
}

func New(env *config.Env, app *laravel.App) Services {
	var superAdmins []int64
	for _, value := range strings.Split(env.String("SAHAKARYA_SUPER_ADMIN_USER_IDS", ""), ",") {
		id, err := strconv.ParseInt(strings.TrimSpace(value), 10, 64)
		if err == nil && id > 0 {
			superAdmins = append(superAdmins, id)
		}
	}
	return Services{
		SuperAdminUserIDs:    superAdmins,
		ContactEmail:         env.String("CONTACT_EMAIL", env.String("MAIL_FROM_ADDRESS", "hello@example.com")),
		NotificationTimezone: env.String("NOTIFICATION_TIMEZONE", "Asia/Kathmandu"),
		Registration:         application.NewRegistration(&infrastructure.UserRepository{}, infrastructure.PasswordHasher{}),
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}

func (s *Services) IsSuperAdmin(userID int64) bool {
	return slices.Contains(s.SuperAdminUserIDs, userID)
}
