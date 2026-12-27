package models

import "time"

type ChatRoom struct {
	ID           int64             `json:"id"`
	TeamID       int64             `json:"team_id"`
	Kind         string            `json:"kind"`
	Name         string            `json:"name"`
	RoomKey      string            `json:"-"`
	CreatedBy    int64             `json:"created_by"`
	CreatedAt    time.Time         `json:"created_at"`
	UpdatedAt    time.Time         `json:"updated_at"`
	Participants []ChatParticipant `json:"participants,omitzero" model:"has_many"`
}
type ChatParticipant struct {
	LastReadMessageID int64     `json:"last_read_message_id"`
	ID                int64     `json:"id"`
	ChatRoomID        int64     `json:"chat_room_id"`
	UserID            int64     `json:"user_id"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
	User              *User     `json:"user,omitzero" model:"belongs_to"`
}
type ChatMessage struct {
	ID         int64     `json:"id"`
	ChatRoomID int64     `json:"chat_room_id"`
	UserID     int64     `json:"user_id"`
	Body       string    `json:"body"`
	ClientID   string    `json:"client_id"`
	FileName   *string   `json:"file_name"`
	FilePath   *string   `json:"-"`
	FileSize   *int64    `json:"file_size"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
	User       *User     `json:"user,omitzero" model:"belongs_to"`
}
