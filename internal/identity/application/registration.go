package application

import (
	"app/internal/identity/domain"
	"app/internal/identity/utils"
	"context"
	"fmt"
	"unicode/utf8"
)

type Registration struct {
	users  domain.Users
	hasher utils.PasswordHasher
}

func NewRegistration(users domain.Users, hasher utils.PasswordHasher) *Registration {
	return &Registration{users: users, hasher: hasher}
}

type RegisterInput struct{ Name, Email, Password string }

func (s *Registration) Register(ctx context.Context, input RegisterInput) (domain.User, error) {
	user, err := domain.NewUser(input.Name, input.Email)
	if err != nil {
		return domain.User{}, err
	}
	if utf8.RuneCountInString(input.Password) < 8 || len(input.Password) > 72 {
		return domain.User{}, &domain.InvalidInput{Field: "password", Message: "Use at least 8 characters and at most 72 bytes."}
	}
	user.PasswordHash, err = s.hasher.Hash(ctx, input.Password)
	if err != nil {
		return domain.User{}, fmt.Errorf("hash registration password: %w", err)
	}
	if err := s.users.Create(ctx, &user); err != nil {
		return domain.User{}, fmt.Errorf("register user: %w", err)
	}
	return user, nil
}
