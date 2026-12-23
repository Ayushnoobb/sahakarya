package infrastructure

import (
	"app/internal/identity/application"
	"context"
	"go.laravel.com/hash"
)

type PasswordHasher struct{}

var _ application.PasswordHasher = PasswordHasher{}

func (PasswordHasher) Hash(ctx context.Context, password string) (string, error) {
	return hash.Make(ctx, password)
}
