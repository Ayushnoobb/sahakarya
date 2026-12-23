package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addTaskDetails(ctx context.Context) error {
	if err := schema.Alter(ctx, "tasks", func(t *schema.Blueprint) {
		t.ForeignID("assignee_id").Nullable().References("users").NullOnDelete()
		t.String("priority").Length(10).Default("medium")
		t.Date("due_date").Nullable()
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "task_images", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("task_id").Constrained().CascadeOnDelete()
		t.String("path")
		t.Timestamps()
	})
}
