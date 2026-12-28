package migrations

import (
	"context"
	"go.laravel.com/db"
)

// Mentions in chat are notifications too, and they have no task.
func allowChatNotifications(ctx context.Context) error {
	_, err := db.Exec(ctx, "alter table task_notifications alter column task_id drop not null")
	return err
}
