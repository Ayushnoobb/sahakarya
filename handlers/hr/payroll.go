package hr

import (
	"bytes"
	"context"
	"encoding/csv"
	"fmt"
	"io"
	"regexp"
	"strconv"
	"strings"
	"time"

	"app/actions"
	"app/mails"
	"app/models"
	"app/services/payslips"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type payrollSummary struct {
	models.HRPayrollEntry
	GrossPay   int64 `json:"gross_pay"`
	Deductions int64 `json:"deductions"`
	NetPay     int64 `json:"net_pay"`
}

type PayrollInput struct {
	MemberID          int64        `json:"member_id"`
	Period            string       `json:"period"`
	Currency          string       `json:"currency"`
	BasePay           string       `json:"base_pay"`
	OvertimePay       string       `json:"overtime_pay"`
	Allowances        string       `json:"allowances"`
	Bonuses           string       `json:"bonuses"`
	BonusItems        []BonusInput `json:"bonus_items"`
	EmployeeSSF       string       `json:"employee_ssf"`
	EmployeePF        string       `json:"employee_pf"`
	EmployerSSF       string       `json:"employer_ssf"`
	EmployerPF        string       `json:"employer_pf"`
	LeaveInstallments int          `json:"leave_installments"`
	DeferExcessLeave  string       `json:"defer_excess_leave"`
	UnpaidLeave       string       `json:"unpaid_leave"`
	TaxWithheld       string       `json:"tax_withheld"`
	OtherDeductions   string       `json:"other_deductions"`
}

func (f *PayrollInput) Rules() validation.Rules {
	if f.LeaveInstallments == 0 {
		f.LeaveInstallments = 1
	}
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Required, rule.Min(1)),
		rule.Field(&f.Period, rule.Required, rule.DateFormat("2006-01")),
		rule.Field(&f.Currency, rule.Required, rule.In("NPR", "USD", "INR", "EUR", "GBP")),
		rule.Field(&f.BasePay, rule.Required),
		rule.Field(&f.BonusItems, rule.Max(20)),
		rule.Field(&f.LeaveInstallments, rule.Between(1, 12)),
		rule.Field(&f.DeferExcessLeave, rule.In("", "yes")),
	)
}

type BonusInput struct {
	Name   string `json:"name"`
	Amount string `json:"amount"`
}

func (f *BonusInput) Rules() validation.Rules {
	f.Name = strings.TrimSpace(f.Name)
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(80)),
		rule.Field(&f.Amount, rule.Required),
	)
}

var payrollAmount = regexp.MustCompile(`^[0-9]{1,9}(\.[0-9]{1,2})?$`)

func (f PayrollInput) amounts() (models.HRPayrollEntry, error) {
	pay := models.HRPayrollEntry{
		MemberID: f.MemberID, Period: f.Period, Currency: f.Currency,
		LeaveInstallments: f.LeaveInstallments, DeferExcessLeave: f.DeferExcessLeave == "yes",
	}
	for _, field := range []struct {
		name   string
		value  string
		target *int64
	}{
		{"base_pay", f.BasePay, &pay.BasePay}, {"overtime_pay", f.OvertimePay, &pay.OvertimePay},
		{"allowances", f.Allowances, &pay.Allowances}, {"bonuses", f.Bonuses, &pay.Bonuses},
		{"unpaid_leave", f.UnpaidLeave, &pay.UnpaidLeave}, {"tax_withheld", f.TaxWithheld, &pay.TaxWithheld},
		{"other_deductions", f.OtherDeductions, &pay.OtherDeductions},
		{"employee_ssf", f.EmployeeSSF, &pay.EmployeeSSF}, {"employee_pf", f.EmployeePF, &pay.EmployeePF},
		{"employer_ssf", f.EmployerSSF, &pay.EmployerSSF}, {"employer_pf", f.EmployerPF, &pay.EmployerPF},
	} {
		value := strings.TrimSpace(field.value)
		if value == "" && field.name != "base_pay" {
			continue
		}
		amount, err := parsePayrollAmount(field.name, value)
		if err != nil {
			return pay, err
		}
		*field.target = amount
	}
	for index, bonus := range f.BonusItems {
		amount, err := parsePayrollAmount(fmt.Sprintf("bonus_items.%d.amount", index), bonus.Amount)
		if err != nil {
			return pay, err
		}
		pay.BonusItems.V = append(pay.BonusItems.V, models.PayrollBonus{Name: bonus.Name, Amount: amount})
		pay.Bonuses += amount
	}
	if pay.NetPay() < 0 {
		return pay, invalid("other_deductions", "Total deductions cannot exceed gross pay.")
	}
	return pay, nil
}

func parsePayrollAmount(field, value string) (int64, error) {
	value = strings.TrimSpace(value)
	if !payrollAmount.MatchString(value) {
		return 0, invalid(field, "Enter a nonnegative amount with up to nine whole digits and two decimal places.")
	}
	whole, fraction, _ := strings.Cut(value, ".")
	units, _ := strconv.ParseInt(whole, 10, 64)
	cents, _ := strconv.ParseInt((fraction + "00")[:2], 10, 64)
	return units*100 + cents, nil
}

func StorePayroll(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[PayrollInput]()
		if err != nil {
			return web.Fail(err)
		}
		calculated, err := input.amounts()
		if err != nil {
			return web.Fail(err)
		}

		return write(r, a, func(ctx context.Context) error {
			existing, err := model.Query[models.HRPayrollEntry]().WhereEq("organization_id", a.organization.ID).
				WhereEq("member_id", input.MemberID).WhereEq("period", input.Period).First(ctx)
			if err != nil && !db.IsNotFound(err) {
				return err
			}
			if existing.PublishedAt != nil {
				return invalid("period", "A payslip for this employee and month has already been published.")
			}
			member, err := findMember(ctx, a.organization.ID, input.MemberID)
			if err != nil {
				return err
			}
			user, err := model.Find[models.User](ctx, member.UserID)
			if err != nil {
				return err
			}

			calculated.OrganizationID, calculated.OrganizationName = a.organization.ID, a.organization.Name
			calculated.EmployeeName, calculated.JobTitle = user.Name, member.JobTitle
			if err := calculatePayrollLeave(ctx, &calculated); err != nil {
				return err
			}
			if existing.ID == 0 {
				return model.Create(ctx, &calculated)
			}
			calculated.ID, calculated.CreatedAt = existing.ID, existing.CreatedAt
			return model.Save(ctx, &calculated)
		})
	})
}

func PublishPayroll(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		pay, err := model.FromRoute[models.HRPayrollEntry](r, "payroll")
		if err != nil {
			return web.Fail(err)
		}
		if pay.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		return write(r, a, func(ctx context.Context) error {
			entry, err := model.Find[models.HRPayrollEntry](ctx, pay.ID)
			if err != nil {
				return err
			}
			if entry.PublishedAt != nil {
				return nil
			}
			if _, err := findMember(ctx, a.organization.ID, entry.MemberID); err != nil {
				return err
			}
			recalculated := entry
			if err := calculatePayrollLeave(ctx, &recalculated); err != nil {
				return err
			}
			if !payrollLeaveUnchanged(entry, recalculated) {
				return invalid("leave_installments", "Leave deductions changed. Recalculate and review this draft before publishing.")
			}
			now := date.Now(ctx).UTC()
			entry.PublishedAt, entry.PublishedBy = &now, &a.userID
			if err := model.Save(ctx, &entry); err != nil {
				return err
			}
			notice := mails.PayslipPublished(a.organization.Name, entry.Period, actions.HRLink(ctx, a.organization.ID))
			return actions.MailOrganizationMember(ctx, entry.MemberID, notice)
		})
	})
}

func DownloadPayroll(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.organization.HREnabled {
			return web.Abort(404)
		}
		pay, err := model.FromRoute[models.HRPayrollEntry](r, "payroll")
		if err != nil {
			return web.Fail(err)
		}
		if pay.OrganizationID != a.organization.ID || (!a.admin && (pay.MemberID != a.member.ID || pay.PublishedAt == nil)) {
			return web.Abort(404)
		}
		var pdf bytes.Buffer
		if err := payslips.Render(&pdf, pay); err != nil {
			return web.Fail(err)
		}
		filename := fmt.Sprintf("payslip-%s-%d.pdf", pay.Period, pay.ID)
		return web.StreamDownload(filename, func(w io.Writer) error {
			_, err := pdf.WriteTo(w)
			return err
		}).WithHeader("Content-Type", "application/pdf").WithHeader("Cache-Control", "private, no-store")
	})
}

func ExportPayroll(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.organization.HREnabled {
			return web.Abort(404)
		}
		if !a.admin {
			return web.Abort(403)
		}
		query, err := r.Query[struct {
			Period string `json:"period"`
		}]()
		if err != nil {
			return web.Fail(err)
		}
		if _, err := time.Parse("2006-01", query.Period); err != nil {
			return web.Abort(400)
		}
		entries, err := model.Query[models.HRPayrollEntry]().WhereEq("organization_id", a.organization.ID).
			WhereEq("period", query.Period).WhereNotNull("published_at").OrderBy("employee_name").OrderBy("id").Get(r)
		if err != nil {
			return web.Fail(err)
		}
		return web.StreamDownload("payroll-"+query.Period+".csv", func(w io.Writer) error {
			out := csv.NewWriter(w)
			if err := out.Write([]string{
				"Employee", "Month", "Currency", "Base pay", "Overtime pay", "Allowances", "Bonuses",
				"Gross pay", "Unpaid leave", "Tax withheld", "Other deductions", "Total deductions", "Net pay",
				"Employee SSF", "Employee PF", "Employer SSF", "Employer PF",
				"Excess leave installments",
			}); err != nil {
				return err
			}
			for _, entry := range entries {
				if err := out.Write([]string{
					csvText(entry.EmployeeName), entry.Period, entry.Currency,
					decimalAmount(entry.BasePay), decimalAmount(entry.OvertimePay), decimalAmount(entry.Allowances),
					decimalAmount(entry.Bonuses), decimalAmount(entry.GrossPay()), decimalAmount(entry.UnpaidLeave),
					decimalAmount(entry.TaxWithheld), decimalAmount(entry.OtherDeductions),
					decimalAmount(entry.Deductions()), decimalAmount(entry.NetPay()),
					decimalAmount(entry.EmployeeSSF), decimalAmount(entry.EmployeePF),
					decimalAmount(entry.EmployerSSF), decimalAmount(entry.EmployerPF),
					decimalAmount(entry.ExcessLeaveDeduction),
				}); err != nil {
					return err
				}
			}
			out.Flush()
			return out.Error()
		}).WithHeader("Cache-Control", "private, no-store")
	})
}

func csvText(value string) string {
	trimmed := strings.TrimSpace(value)
	if trimmed != "" && strings.ContainsRune("=+-@", rune(trimmed[0])) {
		return "'" + value
	}
	return value
}

func decimalAmount(cents int64) string {
	return fmt.Sprintf("%d.%02d", cents/100, cents%100)
}
