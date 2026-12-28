package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addPayrollJurisdiction(ctx context.Context) error {
	for _, name := range []string{"organizations", "teams", "hr_payroll_entries"} {
		value := "NP"
		if name == "teams" {
			value = ""
		}
		if err := schema.Alter(ctx, name, func(t *schema.Blueprint) {
			t.String("payroll_jurisdiction").Default(value)
		}); err != nil {
			return err
		}
	}
	return nil
}
