package models

import (
	"go.laravel.com/auth"
	"time"
)

type Team struct {
	CalendarMode        string    `json:"calendar_mode" db:",default"`
	PayrollJurisdiction string    `json:"payroll_jurisdiction" db:",default"`
	ID                  int64     `json:"id"`
	Name                string    `json:"name"`
	Code                string    `json:"-"`
	OwnerID             int64     `json:"owner_id"`
	OrganizationID      *int64    `json:"organization_id"`
	CreatedAt           time.Time `json:"created_at"`
	UpdatedAt           time.Time `json:"updated_at"`
}

const (
	TeamAdmin  = "admin"
	TeamMember = "member"
	TeamGuest  = "guest"
)

// InviteToTeam allows the owner and anyone the owner made an admin.
func InviteToTeam(team *Team, membership *TeamMembership) auth.Ability[User] {
	return func(user *User) error {
		return auth.Allow(user.ID == team.OwnerID || (membership != nil && membership.Role == TeamAdmin))
	}
}

type TeamMembership struct {
	ID        int64     `json:"id"`
	TeamID    int64     `json:"team_id"`
	UserID    int64     `json:"user_id"`
	Role      string    `json:"role" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	Team      *Team     `json:"team,omitzero" model:"belongs_to"`
	User      *User     `json:"user,omitzero" model:"belongs_to"`
}

type TeamInvitation struct {
	ID         int64      `json:"id"`
	TeamID     int64      `json:"team_id"`
	Email      string     `json:"email"`
	Role       string     `json:"role" db:",default"`
	TokenHash  string     `json:"-"`
	ExpiresAt  time.Time  `json:"expires_at"`
	AcceptedAt *time.Time `json:"accepted_at"`
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
	Team       *Team      `json:"team,omitzero" model:"belongs_to"`
}
