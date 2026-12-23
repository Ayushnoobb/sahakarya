package models

import (
	"go.laravel.com/date"
	"time"
)

type Task struct {
	Position   int64       `json:"position" db:",default"`
	AssigneeID *int64      `json:"assignee_id"`
	Assignee   *User       `json:"assignee,omitzero" model:"belongs_to"`
	Priority   string      `json:"priority" db:",default"`
	DueDate    *date.Date  `json:"due_date"`
	Images     []TaskImage `json:"images" model:"has_many"`

	CategoryID  *int64    `json:"category_id"`
	ID          int64     `json:"id"`
	ProjectID   int64     `json:"project_id"`
	CreatedBy   int64     `json:"created_by"`
	Title       string    `json:"title"`
	Description *string   `json:"description"`
	Status      string    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type TaskImage struct {
	ID        int64     `json:"id"`
	TaskID    int64     `json:"task_id"`
	Path      string    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
