package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addCollaboration(ctx context.Context) error {
	if err := schema.Create(ctx, "task_comments", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("task_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Constrained().CascadeOnDelete()
		t.Text("body")
		t.Timestamps()
		t.Index("task_id", "id")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "task_activities", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("task_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		t.String("kind").Length(40)
		t.String("detail")
		t.Timestamps()
		t.Index("task_id", "id")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "task_files", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("task_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		t.String("name")
		t.String("path")
		t.BigInteger("size")
		t.Timestamps()
		t.Index("task_id", "id")
	}); err != nil {
		return err
	}
	if err := schema.Alter(ctx, "chat_messages", func(t *schema.Blueprint) {
		t.String("file_name").Nullable()
		t.String("file_path").Nullable()
		t.BigInteger("file_size").Nullable()
	}); err != nil {
		return err
	}
	return schema.Alter(ctx, "team_memberships", func(t *schema.Blueprint) {
		t.String("role").Length(20).Default("member")
	})
}
