package hr

import (
	"context"
	"fmt"
	"strings"
	"time"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type LoanInput struct {
	MemberID           int64  `json:"member_id"`
	Currency           string `json:"currency"`
	Principal          string `json:"principal"`
	MonthlyInstallment string `json:"monthly_installment"`
	PaidOn             string `json:"paid_on"`
	FirstPeriod        string `json:"first_period"`
	Reference          string `json:"reference"`
}

func (f *LoanInput) Rules() validation.Rules {
	f.Reference = strings.TrimSpace(f.Reference)
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Required, rule.Min(1)),
		rule.Field(&f.Currency, rule.Required, rule.In("NPR", "INR", "USD", "EUR", "GBP")),
		rule.Field(&f.PaidOn, rule.Required, rule.DateFormat(time.DateOnly)),
		rule.Field(&f.FirstPeriod, rule.Required, rule.DateFormat("2006-01")),
		rule.Field(&f.Reference, rule.Required, rule.Max(100)),
	)
}

func StoreLoan(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		input, err := r.Validate[LoanInput]()
		if err != nil {
			return web.Fail(err)
		}
		principal, err := positiveFinanceAmount("principal", input.Principal)
		if err != nil {
			return web.Fail(err)
		}
		installment, err := positiveFinanceAmount("monthly_installment", input.MonthlyInstallment)
		if err != nil {
			return web.Fail(err)
		}
		if installment > principal {
			return web.Fail(invalid("monthly_installment", "The installment cannot exceed the loan amount."))
		}
		disbursed, _ := time.Parse(time.DateOnly, input.PaidOn)
		if input.FirstPeriod < disbursed.Format("2006-01") {
			return web.Fail(invalid("first_period", "Start repayments in or after the disbursement month."))
		}
		return writeThen(r, a, func(ctx context.Context) error {
			if err := financeDate(ctx, "paid_on", input.PaidOn); err != nil {
				return err
			}
			if _, err := findMember(ctx, a.organization.ID, input.MemberID); err != nil {
				return err
			}
			exists, err := model.Query[models.HRLoan]().WhereEq("organization_id", a.organization.ID).
				WhereEq("reference", input.Reference).Exists(ctx)
			if err != nil {
				return err
			}
			if exists {
				return invalid("reference", "This loan reference is already in use.")
			}
			return model.Create(ctx, &models.HRLoan{
				OrganizationID: a.organization.ID, MemberID: input.MemberID, Currency: input.Currency,
				Principal: principal, MonthlyInstallment: installment, PaidOn: input.PaidOn,
				FirstPeriod: input.FirstPeriod, Reference: input.Reference,
			})
		}, financeRedirect(a.organization.ID, "loans"))
	})
}

type LoanRepaymentInput struct {
	Amount    string `json:"amount"`
	PaidOn    string `json:"paid_on"`
	Reference string `json:"reference"`
}

func (f *LoanRepaymentInput) Rules() validation.Rules {
	f.Reference = strings.TrimSpace(f.Reference)
	return validation.For(f,
		rule.Field(&f.PaidOn, rule.Required, rule.DateFormat(time.DateOnly)),
		rule.Field(&f.Reference, rule.Required, rule.Max(100)),
	)
}

func StoreLoanRepayment(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		loan, err := model.FromRoute[models.HRLoan](r, "loan")
		if err != nil {
			return web.Fail(err)
		}
		if loan.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		input, err := r.Validate[LoanRepaymentInput]()
		if err != nil {
			return web.Fail(err)
		}
		amount, err := positiveFinanceAmount("amount", input.Amount)
		if err != nil {
			return web.Fail(err)
		}
		if input.PaidOn < loan.PaidOn {
			return web.Fail(invalid("paid_on", "A repayment cannot predate the loan."))
		}
		return writeThen(r, a, func(ctx context.Context) error {
			if err := financeDate(ctx, "paid_on", input.PaidOn); err != nil {
				return err
			}
			repayments := model.Query[models.HRLoanRepayment]().WhereEq("loan_id", loan.ID)
			existing, err := repayments.WhereEq("reference", input.Reference).First(ctx)
			if err == nil {
				if existing.Amount == amount && existing.PaidOn == input.PaidOn {
					return nil
				}
				return invalid("reference", "This repayment reference is already in use for this loan.")
			}
			if !db.IsNotFound(err) {
				return err
			}
			paid, err := repayments.Sum[int64](ctx, "amount")
			if err != nil {
				return err
			}
			if amount > loan.Principal-paid {
				return invalid("amount", "The repayment exceeds the outstanding loan balance.")
			}
			return model.Create(ctx, &models.HRLoanRepayment{
				LoanID: loan.ID, Amount: amount, PaidOn: input.PaidOn, Reference: &input.Reference,
			})
		}, financeRedirect(a.organization.ID, "loans"))
	})
}

func loanInstallments(ctx context.Context, pay models.HRPayrollEntry) ([]models.HRLoanRepayment, int64, error) {
	available := pay.NetPay() + pay.LoanDeduction
	if available <= 0 {
		return nil, 0, nil
	}
	loans, err := model.Query[models.HRLoan]().WhereEq("organization_id", pay.OrganizationID).
		WhereEq("member_id", pay.MemberID).WhereEq("currency", pay.Currency).
		Where("first_period", "<=", pay.Period).OrderBy("first_period").OrderBy("id").Get(ctx)
	if err != nil {
		return nil, 0, err
	}
	var installments []models.HRLoanRepayment
	var total int64
	for _, loan := range loans {
		paid, err := model.Query[models.HRLoanRepayment]().WhereEq("loan_id", loan.ID).Sum[int64](ctx, "amount")
		if err != nil {
			return nil, 0, err
		}
		amount := min(loan.MonthlyInstallment, loan.Principal-paid, available-total)
		if amount > 0 {
			installments = append(installments, models.HRLoanRepayment{LoanID: loan.ID, Amount: amount})
			total += amount
		}
		if total == available {
			break
		}
	}
	return installments, total, nil
}

func financeRedirect(orgID int64, section string) *web.Response {
	return web.Redirect(fmt.Sprintf("/organizations/%d/hr/%s", orgID, section))
}

func financeDate(ctx context.Context, field, value string) error {
	if value > date.Now(ctx).Format(time.DateOnly) {
		return invalid(field, "The date cannot be in the future.")
	}
	return nil
}

func positiveFinanceAmount(field, value string) (int64, error) {
	amount, err := parsePayrollAmount(field, value)
	if err != nil {
		return 0, err
	}
	if amount == 0 {
		return 0, invalid(field, "Enter an amount greater than zero.")
	}
	return amount, nil
}
