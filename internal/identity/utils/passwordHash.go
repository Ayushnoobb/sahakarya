package utils

import (
	context "context"
)

type PasswordHasher interface {
	Hash(context.Context, string) (string, error)
}
