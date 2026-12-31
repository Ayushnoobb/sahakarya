package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addDefaultEmployeeShift(ctx context.Context) error {
	return schema.Alter(ctx, "organization_members", func(table *schema.Blueprint) {
		table.ForeignID("default_shift_id").Nullable().References("hr_shifts").NullOnDelete()
	})
}
