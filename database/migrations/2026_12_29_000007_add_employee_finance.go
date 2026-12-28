package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addEmployeeFinance(ctx context.Context) error {
	if err := schema.Create(ctx, "hr_loans", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("organization_id").Constrained().CascadeOnDelete()
		t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
		t.String("currency").Length(3)
		t.BigInteger("principal")
		t.BigInteger("monthly_installment")
		t.String("paid_on").Length(10)
		t.String("first_period").Length(7)
		t.String("reference").Length(100)
		t.Unique("organization_id", "reference")
		t.Index("organization_id", "member_id")
		t.Timestamps()
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "hr_loan_repayments", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("loan_id").References("hr_loans").CascadeOnDelete()
		t.ForeignID("payroll_id").Nullable().References("hr_payroll_entries").CascadeOnDelete()
		t.BigInteger("amount")
		t.String("paid_on").Length(10)
		t.String("reference").Length(100).Nullable()
		t.Unique("loan_id", "payroll_id")
		t.Unique("loan_id", "reference")
		t.Timestamps()
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "hr_reimbursements", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("organization_id").Constrained().CascadeOnDelete()
		t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
		t.String("description").Length(200)
		t.String("expense_on").Length(10)
		t.String("currency").Length(3)
		t.BigInteger("amount")
		t.String("status").Length(10)
		t.String("paid_on").Length(10).Nullable()
		t.String("payment_reference").Length(100).Nullable()
		t.Unique("organization_id", "payment_reference")
		t.Index("organization_id", "member_id")
		t.Timestamps()
	}); err != nil {
		return err
	}
	return schema.Alter(ctx, "hr_payroll_entries", func(t *schema.Blueprint) {
		t.BigInteger("loan_deduction").Default(0)
	})
}
