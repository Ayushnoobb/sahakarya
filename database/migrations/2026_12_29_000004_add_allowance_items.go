package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addAllowanceItems(ctx context.Context) error {
	for _, name := range []string{"hr_salaries", "hr_payroll_entries"} {
		if err := schema.Alter(ctx, name, func(t *schema.Blueprint) {
			t.JSON("allowance_items").Default("[]")
		}); err != nil {
			return err
		}
	}
	return nil
}
