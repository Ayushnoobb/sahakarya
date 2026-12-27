package models

import "time"

type RegistrationCode struct {
	ID        int64
	Email     string
	CodeHash  string `json:"-"`
	ExpiresAt time.Time
	SentAt    *time.Time
	Attempts  int
	CreatedAt time.Time
	UpdatedAt time.Time
}
