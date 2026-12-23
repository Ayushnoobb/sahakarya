package application

import (
	"app/internal/identity/domain"
	"context"
	// "fmt"
	// "unicode/utf8"
)

type PasswordHasher interface {
	Hash(context.Context, string) (string, error)
}
type Login struct {
	users  domain.Users
	hasher PasswordHasher
}
