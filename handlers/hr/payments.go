package hr

import (
	"context"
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

type PaymentInput struct {
	PayrollID int64  `json:"payroll_id"`
	MemberID  int64  `json:"member_id"`
	Currency  string `json:"currency"`
	Amount    string `json:"amount"`
	PaidOn    string `json:"paid_on"`
	Method    string `json:"method"`
	Reference string `json:"reference"`
}

func (f *PaymentInput) Rules() validation.Rules {
	f.Reference = strings.TrimSpace(f.Reference)
	return validation.For(f,
		rule.Field(&f.Amount, rule.Required),
		rule.Field(&f.PaidOn, rule.Required, rule.DateFormat(time.DateOnly)),
		rule.Field(&f.Method, rule.Required, rule.In("bank_transfer", "cash", "cheque", "other")),
		rule.Field(&f.Reference, rule.Required, rule.Max(100)),
	)
}

func StorePayment(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		input, err := r.Validate[PaymentInput]()
		if err != nil {
			return web.Fail(err)
		}
		amount, err := parsePayrollAmount("amount", input.Amount)
		if err != nil {
			return web.Fail(err)
		}
		if amount == 0 {
			return web.Fail(invalid("amount", "Enter an amount greater than zero."))
		}

		return write(r, a, func(ctx context.Context) error {
			if input.PaidOn > date.Now(ctx).Format(time.DateOnly) {
				return invalid("paid_on", "The payment date cannot be in the future.")
			}
			entry := models.HRPayment{
				OrganizationID: a.organization.ID, RecordedBy: &a.userID, Amount: amount,
				PaidOn: input.PaidOn, Method: input.Method, Reference: input.Reference,
			}
			existing, err := model.Query[models.HRPayment]().WhereEq("organization_id", a.organization.ID).WhereEq("reference", input.Reference).First(ctx)
			if err != nil && !db.IsNotFound(err) {
				return err
			}
			if input.PayrollID != 0 {
				payroll, err := model.Query[models.HRPayrollEntry]().WhereEq("organization_id", a.organization.ID).
					WhereEq("id", input.PayrollID).WhereNotNull("published_at").First(ctx)
				if db.IsNotFound(err) {
					return invalid("payroll_id", "Choose a published payslip in this organization.")
				}
				if err != nil {
					return err
				}
				entry.Kind, entry.MemberID, entry.Currency, entry.PayrollID = "salary", payroll.MemberID, payroll.Currency, &payroll.ID
				if existing.ID == 0 {
					paid, err := model.Query[models.HRPayment]().WhereEq("payroll_id", payroll.ID).Sum[int64](ctx, "amount")
					if err != nil {
						return err
					}
					if amount > payroll.NetPay()-paid {
						return invalid("amount", "The amount exceeds the remaining salary payable.")
					}
				}
			} else {
				if _, err := findMember(ctx, a.organization.ID, input.MemberID); err != nil {
					return err
				}
				switch input.Currency {
				case "NPR", "USD", "INR", "EUR", "GBP":
				default:
					return invalid("currency", "Choose a supported currency.")
				}
				entry.Kind, entry.MemberID, entry.Currency = "advance", input.MemberID, input.Currency
			}
			if existing.ID != 0 {
				if samePayment(existing, entry) {
					return nil
				}
				return invalid("reference", "This payment reference has already been used.")
			}
			return model.Create(ctx, &entry)
		})
	})
}

func samePayment(existing, entry models.HRPayment) bool {
	if existing.PayrollID == nil || entry.PayrollID == nil {
		if existing.PayrollID != nil || entry.PayrollID != nil {
			return false
		}
	} else if *existing.PayrollID != *entry.PayrollID {
		return false
	}
	return existing.MemberID == entry.MemberID && existing.Kind == entry.Kind && existing.Currency == entry.Currency &&
		existing.Amount == entry.Amount && existing.PaidOn == entry.PaidOn && existing.Method == entry.Method
}
