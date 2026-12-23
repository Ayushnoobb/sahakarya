package infrastructure

import (
	"app/internal/identity/domain"
	"app/models"
	"context"
	"errors"
	"fmt"
	"github.com/jackc/pgx/v5/pgconn"
	"go.laravel.com/model"
)

type UserRepository struct{}

var _ domain.Users = (*UserRepository)(nil)

func (*UserRepository) Create(ctx context.Context, user *domain.User) error {
	record := models.User{Name: user.Name, Email: user.Email, Password: user.PasswordHash}
	if err := model.Create(ctx, &record); err != nil {
		var postgresError *pgconn.PgError
		if errors.As(err, &postgresError) && postgresError.Code == "23505" && postgresError.ConstraintName == "users_email_unique" {
			return domain.ErrEmailTaken
		}
		return fmt.Errorf("create user: %w", err)
	}
	user.ID = record.ID
	return nil
}
