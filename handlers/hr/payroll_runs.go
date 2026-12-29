package hr

import (
	"context"
	"strings"

	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type PayrollRunInput struct {
	Period     string  `json:"period"`
	Selection  string  `json:"selection"`
	MemberIDs  []int64 `json:"member_ids"`
	BonusName  string  `json:"bonus_name"`
	BonusBasis string  `json:"bonus_basis"`
	BonusValue string  `json:"bonus_value"`
}

func (f *PayrollRunInput) Rules() validation.Rules {
	f.BonusName = strings.TrimSpace(f.BonusName)
	return validation.For(f,
		rule.Field(&f.Period, rule.Required, rule.DateFormat("2006-01")),
		rule.Field(&f.Selection, rule.In("all", "selected")),
		rule.Field(&f.MemberIDs, rule.Each(rule.Min(1), rule.Distinct)),
		rule.Field(&f.BonusBasis, rule.In("basic", "gross", "ctc", "custom")),
		rule.Field(&f.BonusName, rule.Max(80)),
	)
}

type runBonus struct {
	name, basis string
	value       int64
}

func (f PayrollRunInput) bonus() (runBonus, error) {
	bonus := runBonus{name: f.BonusName, basis: f.BonusBasis}
	if bonus.basis == "" {
		if bonus.name != "" || strings.TrimSpace(f.BonusValue) != "" {
			return bonus, invalid("bonus_basis", "Choose a bonus basis.")
		}
		return bonus, nil
	}
	if bonus.name == "" {
		return bonus, invalid("bonus_name", "Enter a bonus name.")
	}
	amount, err := parsePayrollAmount("bonus_value", f.BonusValue)
	if err != nil {
		return bonus, err
	}
	if amount == 0 {
		return bonus, invalid("bonus_value", "Enter a bonus greater than zero.")
	}
	bonus.value = amount
	return bonus, nil
}

func (bonus runBonus) apply(draft *models.HRPayrollEntry) error {
	if bonus.basis == "" {
		return nil
	}
	amount := bonus.value
	if bonus.basis != "custom" {
		basis := draft.BasePay
		switch bonus.basis {
		case "gross":
			basis = draft.GrossPay()
		case "ctc":
			basis = draft.GrossPay() + draft.EmployerSSF + draft.EmployerPF
		}
		const maxBonus = int64(99999999999)
		if basis > (maxBonus*10000+4999)/bonus.value {
			return invalid("bonus_value", "The calculated bonus exceeds the supported amount.")
		}
		amount = (basis*bonus.value + 5000) / 10000
	}
	if amount > 0 {
		draft.Bonuses = amount
		draft.BonusItems.V = []models.PayrollItem{{Name: bonus.name, Amount: amount}}
	}
	return nil
}

func StorePayrollRun(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		input, err := r.Validate[PayrollRunInput]()
		if err != nil {
			return web.Fail(err)
		}
		if input.Selection == "selected" && len(input.MemberIDs) == 0 {
			return web.Fail(invalid("member_ids", "Select at least one employee."))
		}
		bonus, err := input.bonus()
		if err != nil {
			return web.Fail(err)
		}
		return write(r, a, func(ctx context.Context) error {
			query := model.Query[models.OrganizationMember]().WhereEq("organization_id", a.organization.ID).WhereEq("active", true)
			if len(input.MemberIDs) > 0 {
				query = query.WhereIn("id", input.MemberIDs)
			}
			members, err := query.OrderBy("id").Get(ctx)
			if err != nil {
				return err
			}
			if len(input.MemberIDs) > 0 && len(members) != len(input.MemberIDs) {
				return invalid("member_ids", "Select only active employees in this organization.")
			}
			drafted := 0
			for _, member := range members {
				created, err := draftPayroll(ctx, a.organization, member, input.Period, bonus)
				if err != nil {
					return err
				}
				if created {
					drafted++
				}
			}
			if drafted == 0 {
				return invalid("period", "The selected employees already have payroll for this month or have no salary or earlier payroll to start from.")
			}
			return nil
		})
	})
}

func draftPayroll(ctx context.Context, org models.Organization, member models.OrganizationMember, period string, bonus runBonus) (bool, error) {
	entries := func() *model.Builder[models.HRPayrollEntry] {
		return model.Query[models.HRPayrollEntry]().WhereEq("organization_id", org.ID).WhereEq("member_id", member.ID)
	}
	exists, err := entries().WhereEq("period", period).Exists(ctx)
	if err != nil || exists {
		return false, err
	}
	jurisdiction, err := payrollJurisdiction(ctx, org, member.UserID)
	if err != nil {
		return false, err
	}
	rules := models.PayrollRulesFor(jurisdiction)
	var draft models.HRPayrollEntry
	salary, found, err := salaryFor(ctx, org.ID, member.ID, period)
	if err != nil {
		return false, err
	}
	if found {
		pay := salary.Breakdown(rules)
		draft = models.HRPayrollEntry{
			Currency: salary.Currency, BasePay: pay.Base, Allowances: pay.Allowances, TaxWithheld: pay.Tax,
			AllowanceItems: salary.AllowanceItems,
			EmployeeSSF:    pay.EmployeeSSF, EmployeePF: pay.EmployeePF, EmployeeCIT: pay.CIT,
			EmployerSSF: pay.EmployerSSF, EmployerPF: pay.EmployerPF,
		}
	} else {
		last, err := entries().Where("period", "<", period).OrderByDesc("period").First(ctx)
		if db.IsNotFound(err) {
			return false, nil
		}
		if err != nil {
			return false, err
		}
		draft = models.HRPayrollEntry{
			Currency: last.Currency, BasePay: last.BasePay, Allowances: last.Allowances,
			AllowanceItems: last.AllowanceItems,
			TaxWithheld:    last.TaxWithheld, OtherDeductions: last.OtherDeductions,
			EmployeeSSF: last.EmployeeSSF, EmployeePF: last.EmployeePF, EmployeeCIT: last.EmployeeCIT,
			EmployerSSF: last.EmployerSSF, EmployerPF: last.EmployerPF,
		}
		if last.PayrollJurisdiction != jurisdiction {
			draft.TaxWithheld = 0
		} else if last.Bonuses > 0 && last.TaxWithheld == last.EstimatedTax(last.Bonuses) {
			draft.TaxWithheld = last.EstimatedTax(0)
		}
	}
	user, err := model.Find[models.User](ctx, member.UserID)
	if err != nil {
		return false, err
	}
	draft.OrganizationID, draft.OrganizationName, draft.MemberID = org.ID, org.Name, member.ID
	draft.EmployeeName, draft.JobTitle, draft.Period, draft.LeaveInstallments = user.Name, member.JobTitle, period, 1
	draft.PayrollJurisdiction = jurisdiction
	if err := bonus.apply(&draft); err != nil {
		return false, err
	}
	if draft.Bonuses > 0 && draft.Currency == rules.Currency && len(rules.TaxBands) > 0 {
		draft.TaxWithheld = draft.EstimatedTax(draft.Bonuses)
	}
	if err := calculatePayrollDeductions(ctx, &draft); err != nil {
		return false, err
	}
	return true, model.Create(ctx, &draft)
}
