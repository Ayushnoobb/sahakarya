package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func extendPayrollRecords(ctx context.Context) error {
	if err := schema.Alter(ctx, "hr_leave_policies", func(t *schema.Blueprint) {
		t.String("allowance_period").Default("year")
		t.Boolean("deduct_excess").Default(false)
	}); err != nil {
		return err
	}
	if err := schema.Alter(ctx, "hr_payroll_entries", func(t *schema.Blueprint) {
		t.BigInteger("employee_ssf").Default(0)
		t.BigInteger("employee_pf").Default(0)
		t.BigInteger("employer_ssf").Default(0)
		t.BigInteger("employer_pf").Default(0)
		t.JSON("bonus_items").Nullable()
		t.JSON("new_leave_dates").Nullable()
		t.BigInteger("new_leave_total").Default(0)
		t.BigInteger("excess_leave_deduction").Default(0)
		t.Integer("leave_installments").Default(1)
		t.Boolean("defer_excess_leave").Default(false)
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "hr_payments", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("organization_id").Constrained().CascadeOnDelete()
		t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
		t.ForeignID("payroll_id").Nullable().References("hr_payroll_entries").CascadeOnDelete()
		t.ForeignID("recorded_by").Nullable().References("users").NullOnDelete()
		t.String("kind")
		t.String("currency").Length(3)
		t.BigInteger("amount")
		t.String("paid_on").Length(10)
		t.String("method")
		t.String("reference").Length(100)
		t.Unique("organization_id", "reference")
		t.Index("organization_id", "member_id", "paid_on")
		t.Index("payroll_id")
		t.Timestamps()
	})
}
