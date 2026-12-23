package domain

import (
	"context"
	"errors"
	"net/mail"
	"strings"
	"unicode/utf8"
)

var ErrEmailTaken = errors.New("email is already registered")

type InvalidInput struct{ Field, Message string }

func (e *InvalidInput) Error() string { return e.Message }

type User struct {
	ID           int64
	Name         string
	Email        string
	PasswordHash string `json:"-"`
}

func NewUser(name, email string) (User, error) {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))
	if name == "" || utf8.RuneCountInString(name) > 255 {
		return User{}, &InvalidInput{"name", "Enter a name of up to 255 characters."}
	}
	address, err := mail.ParseAddress(email)
	if err != nil || address.Address != email || len(email) > 255 {
		return User{}, &InvalidInput{"email", "Enter a valid email address."}
	}
	return User{Name: name, Email: email}, nil
}

type Users interface {
	Create(context.Context, *User) error
}
