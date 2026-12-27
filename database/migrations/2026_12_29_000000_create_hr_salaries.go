package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createHRSalaries(ctx context.Context) error {
	if err := schema.Alter(ctx, "hr_payroll_entries", func(t *schema.Blueprint) {
		t.BigInteger("employee_cit").Default(0)
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "hr_salaries", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("organization_id").Constrained().CascadeOnDelete()
		t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
		t.ForeignID("set_by").Nullable().References("users").NullOnDelete()
		t.String("effective_from").Length(7)
		t.String("currency").Length(3)
		t.BigInteger("base_salary")
		t.BigInteger("allowances").Default(0)
		t.Integer("employee_ssf_rate").Default(0)
		t.Integer("employer_ssf_rate").Default(0)
		t.Integer("employee_pf_rate").Default(0)
		t.Integer("employer_pf_rate").Default(0)
		t.BigInteger("cit").Default(0)
		t.Unique("member_id", "effective_from")
		t.Index("organization_id", "member_id")
		t.Timestamps()
	})
}
