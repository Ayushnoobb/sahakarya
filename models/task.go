package models

import (
	"go.laravel.com/date"
	"time"
)

type Task struct {
	Position    int64       `json:"position" db:",default"`
	AssigneeID  *int64      `json:"assignee_id"`
	AssigneeIDs string      `json:"assignee_ids" db:"assignee_ids"`
	Assignee    *User       `json:"assignee,omitzero" model:"belongs_to"`
	Priority    string      `json:"priority" db:",default"`
	DueDate     *date.Date  `json:"due_date"`
	Images      []TaskImage `json:"images" model:"has_many"`

	CategoryID  *int64    `json:"category_id"`
	ID          int64     `json:"id"`
	ProjectID   int64     `json:"project_id"`
	CreatedBy   int64     `json:"created_by"`
	ReportedBy  string    `json:"reported_by"`
	Title       string    `json:"title"`
	Description *string   `json:"description"`
	Status      string    `json:"status"`
	Tags        string    `json:"tags"`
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

type TaskComment struct {
	ID        int64     `json:"id"`
	TaskID    int64     `json:"task_id"`
	UserID    int64     `json:"user_id"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	User      *User     `json:"user,omitzero" model:"belongs_to"`
}

type TaskActivity struct {
	ID        int64     `json:"id"`
	TaskID    int64     `json:"task_id"`
	UserID    *int64    `json:"user_id"`
	Kind      string    `json:"kind"`
	Detail    string    `json:"detail"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	User      *User     `json:"user,omitzero" model:"belongs_to"`
}

type TaskFile struct {
	ID        int64     `json:"id"`
	TaskID    int64     `json:"task_id"`
	UserID    *int64    `json:"user_id"`
	Name      string    `json:"name"`
	Path      string    `json:"-"`
	Size      int64     `json:"size"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
