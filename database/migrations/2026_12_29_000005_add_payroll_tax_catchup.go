package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addPayrollTaxCatchup(ctx context.Context) error {
	return schema.Alter(ctx, "hr_payroll_entries", func(t *schema.Blueprint) {
		t.BigInteger("tax_catchup").Default(0)
	})
}
