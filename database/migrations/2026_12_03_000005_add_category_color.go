package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addCategoryColor(ctx context.Context) error {
	return schema.Alter(ctx, "categories", func(table *schema.Blueprint) {
		table.String("color").Length(7).Default("#6366F1")
	})
}
