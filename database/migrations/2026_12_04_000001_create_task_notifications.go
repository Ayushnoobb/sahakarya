package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func createTaskNotifications(ctx context.Context) error {
	return schema.Create(ctx, "task_notifications", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("user_id").Constrained().CascadeOnDelete()
		t.ForeignID("task_id").Constrained().CascadeOnDelete()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.String("kind").Length(40)
		t.String("title")
		t.Text("body")
		t.String("url")
		t.String("dedupe_key").Nullable().Unique()
		t.Timestamp("read_at").Nullable()
		t.Timestamps()
		t.Index("user_id", "read_at", "id")
	})
}
