package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func createProjectsTable(ctx context.Context) error {
	return schema.Create(ctx, "projects", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("team_id").Constrained().CascadeOnDelete()
		table.ForeignID("created_by").References("users").CascadeOnDelete()
		table.String("name").Length(100)
		table.Text("description").Nullable()
		table.Timestamps()
		table.Index("team_id", "created_at", "id")
	})
}
