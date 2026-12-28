package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addTaskReportedBy(ctx context.Context) error {
	return schema.Alter(ctx, "tasks", func(table *schema.Blueprint) {
		table.Text("reported_by").Default("")
	})
}
