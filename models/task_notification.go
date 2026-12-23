package models

import "time"

type TaskNotification struct {
	ID        int64      `json:"id"`
	UserID    int64      `json:"-"`
	TaskID    int64      `json:"task_id"`
	TeamID    int64      `json:"team_id"`
	Kind      string     `json:"kind"`
	Title     string     `json:"title"`
	Body      string     `json:"body"`
	URL       string     `json:"url"`
	DedupeKey *string    `json:"-"`
	ReadAt    *time.Time `json:"read_at"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
}
