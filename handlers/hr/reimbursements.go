package hr

import (
	"context"
	"strings"
	"time"

	"app/models"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type ReimbursementInput struct {
	MemberID    int64  `json:"member_id"`
	Description string `json:"description"`
	ExpenseOn   string `json:"expense_on"`
	Currency    string `json:"currency"`
	Amount      string `json:"amount"`
}

func (f *ReimbursementInput) Rules() validation.Rules {
	f.Description = strings.TrimSpace(f.Description)
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Min(0)),
		rule.Field(&f.Description, rule.Required, rule.Max(200)),
		rule.Field(&f.ExpenseOn, rule.Required, rule.DateFormat(time.DateOnly)),
		rule.Field(&f.Currency, rule.Required, rule.In("NPR", "INR", "USD", "EUR", "GBP")),
	)
}

func StoreReimbursement(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		input, err := r.Validate[ReimbursementInput]()
		if err != nil {
			return web.Fail(err)
		}
		amount, err := positiveFinanceAmount("amount", input.Amount)
		if err != nil {
			return web.Fail(err)
		}
		memberID := a.member.ID
		if input.MemberID != 0 {
			if !a.finance && input.MemberID != memberID {
				return web.Abort(403)
			}
			memberID = input.MemberID
		}
		return writeThen(r, a, func(ctx context.Context) error {
			if err := financeDate(ctx, "expense_on", input.ExpenseOn); err != nil {
				return err
			}
			if _, err := findMember(ctx, a.organization.ID, memberID); err != nil {
				return err
			}
			return model.Create(ctx, &models.HRReimbursement{
				OrganizationID: a.organization.ID, MemberID: memberID, Description: input.Description,
				ExpenseOn: input.ExpenseOn, Currency: input.Currency, Amount: amount, Status: "pending",
			})
		}, financeRedirect(a.organization.ID, "reimbursements"))
	})
}

type ReimbursementUpdate struct {
	Status    string `json:"status"`
	PaidOn    string `json:"paid_on"`
	Reference string `json:"reference"`
}

func (f *ReimbursementUpdate) Rules() validation.Rules {
	f.Reference = strings.TrimSpace(f.Reference)
	return validation.For(f,
		rule.Field(&f.Status, rule.Required, rule.In("approved", "rejected", "paid")),
		rule.Field(&f.Reference, rule.Max(100)),
	)
}

func UpdateReimbursement(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		claim, err := model.FromRoute[models.HRReimbursement](r, "reimbursement")
		if err != nil {
			return web.Fail(err)
		}
		if claim.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		input, err := r.Validate[ReimbursementUpdate]()
		if err != nil {
			return web.Fail(err)
		}
		return writeThen(r, a, func(ctx context.Context) error {
			entry, err := model.Find[models.HRReimbursement](ctx, claim.ID)
			if err != nil {
				return err
			}
			if input.Status == "paid" {
				if entry.Status == "paid" && entry.PaidOn != nil && *entry.PaidOn == input.PaidOn &&
					entry.PaymentReference != nil && *entry.PaymentReference == input.Reference {
					return nil
				}
				if entry.Status != "approved" {
					return invalid("status", "Only an approved claim can be marked paid.")
				}
				if _, err := time.Parse(time.DateOnly, input.PaidOn); err != nil || input.PaidOn < entry.ExpenseOn {
					return invalid("paid_on", "Enter a payment date on or after the expense date.")
				}
				if err := financeDate(ctx, "paid_on", input.PaidOn); err != nil {
					return err
				}
				if input.Reference == "" {
					return invalid("reference", "Enter the payment reference.")
				}
				exists, err := model.Query[models.HRReimbursement]().WhereEq("organization_id", a.organization.ID).
					WhereEq("payment_reference", input.Reference).Exists(ctx)
				if err != nil {
					return err
				}
				if exists {
					return invalid("reference", "This reimbursement payment reference is already in use.")
				}
				entry.PaidOn, entry.PaymentReference = &input.PaidOn, &input.Reference
			} else if entry.Status != "pending" {
				return invalid("status", "Only a pending claim can be approved or rejected.")
			}
			entry.Status = input.Status
			return model.Save(ctx, &entry)
		}, financeRedirect(a.organization.ID, "reimbursements"))
	})
}
