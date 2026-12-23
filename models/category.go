package models

import "time"

type Category struct {
	Position  int64     `json:"position" db:",default"`
	Color     string    `json:"color" db:",default"`
	ID        int64     `json:"id"`
	ProjectID int64     `json:"project_id"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
