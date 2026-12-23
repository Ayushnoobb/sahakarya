package models

import "time"

type Project struct {
	ID          int64     `json:"id"`
	TeamID      int64     `json:"team_id"`
	CreatedBy   int64     `json:"created_by"`
	Name        string    `json:"name"`
	Description *string   `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}
