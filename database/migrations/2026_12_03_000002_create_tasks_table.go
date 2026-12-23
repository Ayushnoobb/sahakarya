package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func createTasksTable(ctx context.Context) error {
	return schema.Create(ctx, "tasks", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.ForeignID("created_by").References("users").CascadeOnDelete()
		table.String("title").Length(200)
		table.Text("description").Nullable()
		table.String("status").Length(30)
		table.Timestamps()
		table.Index("project_id", "status", "id")
	})
}
