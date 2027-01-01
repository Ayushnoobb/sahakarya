package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
)

type User struct {
	ID              int64      `json:"id"`
	Name            string     `json:"name"`
	Email           string     `json:"email"`
	EmailVerifiedAt *time.Time `json:"email_verified_at"`
	Password        string     `json:"-"`
	RememberToken   *string    `json:"-"`
	DigestEmails    bool       `json:"-" db:",default"`
	WorkspaceMode   string     `json:"-" db:",default"`
	PlanID          *int64     `json:"-"`
	PlanExpiresAt   *time.Time `json:"-"`
	PlanNote        string     `json:"-" db:",default"`
	SuspendedAt     *time.Time `json:"-"`
	SuspendedReason string     `json:"-" db:",default"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}
