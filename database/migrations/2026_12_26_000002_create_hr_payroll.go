package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createHRPayroll(ctx context.Context) error {
	return schema.Create(ctx, "hr_payroll_entries", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("organization_id").Constrained().CascadeOnDelete()
		t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
		t.String("period").Length(7)
		t.String("currency").Length(3)
		t.String("organization_name")
		t.String("employee_name")
		t.String("job_title")
		t.BigInteger("base_pay")
		t.BigInteger("overtime_pay")
		t.BigInteger("allowances")
		t.BigInteger("bonuses")
		t.BigInteger("unpaid_leave")
		t.BigInteger("tax_withheld")
		t.BigInteger("other_deductions")
		t.Timestamp("published_at").Nullable()
		t.ForeignID("published_by").Nullable().References("users").NullOnDelete()
		t.Unique("organization_id", "member_id", "period")
		t.Timestamps()
	})
}
