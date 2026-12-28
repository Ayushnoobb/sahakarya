package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addTaskTags(ctx context.Context) error {
	return schema.Alter(ctx, "tasks", func(table *schema.Blueprint) {
		table.Text("tags").Default("")
	})
}
