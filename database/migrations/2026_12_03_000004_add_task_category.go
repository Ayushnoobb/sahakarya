package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addTaskCategory(ctx context.Context) error {
	return schema.Alter(ctx, "tasks", func(table *schema.Blueprint) {
		table.ForeignID("category_id").Nullable().Constrained().NullOnDelete()
	})
}
