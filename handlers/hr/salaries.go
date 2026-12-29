package hr

import (
	"context"
	"regexp"
	"strconv"
	"strings"

	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type salarySummary struct {
	models.HRSalary
	Breakdown models.SalaryBreakdown `json:"breakdown"`
}

type SalaryInput struct {
	MemberID        int64              `json:"member_id"`
	EffectiveFrom   string             `json:"effective_from"`
	Currency        string             `json:"currency"`
	BaseSalary      string             `json:"base_salary"`
	Allowances      string             `json:"allowances"`
	AllowanceItems  []PayrollItemInput `json:"allowance_items"`
	EmployeeSSFRate string             `json:"employee_ssf_rate"`
	EmployerSSFRate string             `json:"employer_ssf_rate"`
	EmployeePFRate  string             `json:"employee_pf_rate"`
	EmployerPFRate  string             `json:"employer_pf_rate"`
	CIT             string             `json:"cit"`
}

func (f *SalaryInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Required, rule.Min(1)),
		rule.Field(&f.EffectiveFrom, rule.Required, rule.DateFormat("2006-01")),
		rule.Field(&f.Currency, rule.Required, rule.In("NPR", "USD", "INR", "EUR", "GBP")),
		rule.Field(&f.BaseSalary, rule.Required),
		rule.Field(&f.AllowanceItems, rule.Max(20)),
	)
}

var salaryRate = regexp.MustCompile(`^[0-9]{1,2}(\.[0-9]{1,2})?$`)

func (f SalaryInput) salary() (models.HRSalary, error) {
	salary := models.HRSalary{MemberID: f.MemberID, EffectiveFrom: f.EffectiveFrom, Currency: f.Currency}
	for _, field := range []struct {
		name   string
		value  string
		target *int64
	}{
		{"base_salary", f.BaseSalary, &salary.BaseSalary}, {"allowances", f.Allowances, &salary.Allowances}, {"cit", f.CIT, &salary.CIT},
	} {
		if strings.TrimSpace(field.value) == "" && field.name != "base_salary" {
			continue
		}
		amount, err := parsePayrollAmount(field.name, field.value)
		if err != nil {
			return salary, err
		}
		*field.target = amount
	}
	if salary.BaseSalary == 0 {
		return salary, invalid("base_salary", "Enter a base salary greater than zero.")
	}
	items, total, err := parsePayItems("allowance_items", f.AllowanceItems)
	if err != nil {
		return salary, err
	}
	salary.AllowanceItems.V = items
	salary.Allowances += total
	for _, field := range []struct {
		name   string
		value  string
		target *int
	}{
		{"employee_ssf_rate", f.EmployeeSSFRate, &salary.EmployeeSSFRate}, {"employer_ssf_rate", f.EmployerSSFRate, &salary.EmployerSSFRate},
		{"employee_pf_rate", f.EmployeePFRate, &salary.EmployeePFRate}, {"employer_pf_rate", f.EmployerPFRate, &salary.EmployerPFRate},
	} {
		value := strings.TrimSpace(field.value)
		if value == "" {
			continue
		}
		if !salaryRate.MatchString(value) {
			return salary, invalid(field.name, "Enter a percentage below 100 with up to two decimal places.")
		}
		whole, fraction, _ := strings.Cut(value, ".")
		percent, _ := strconv.Atoi(whole)
		hundredths, _ := strconv.Atoi((fraction + "00")[:2])
		*field.target = percent*100 + hundredths
	}
	return salary, nil
}

func StoreSalary(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		input, err := r.Validate[SalaryInput]()
		if err != nil {
			return web.Fail(err)
		}
		salary, err := input.salary()
		if err != nil {
			return web.Fail(err)
		}
		return write(r, a, func(ctx context.Context) error {
			member, err := findMember(ctx, a.organization.ID, input.MemberID)
			if err != nil {
				return err
			}
			jurisdiction, err := payrollJurisdiction(ctx, a.organization, member.UserID)
			if err != nil {
				return err
			}
			if salary.Breakdown(models.PayrollRulesFor(jurisdiction)).Net < 0 {
				return invalid("cit", "Deductions cannot exceed the gross salary.")
			}
			existing, err := model.Query[models.HRSalary]().WhereEq("member_id", input.MemberID).
				WhereEq("effective_from", input.EffectiveFrom).First(ctx)
			if err != nil && !db.IsNotFound(err) {
				return err
			}
			salary.OrganizationID, salary.SetBy = a.organization.ID, &a.userID
			if existing.ID == 0 {
				return model.Create(ctx, &salary)
			}
			salary.ID, salary.CreatedAt = existing.ID, existing.CreatedAt
			return model.Save(ctx, &salary)
		})
	})
}

func DestroySalary(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.finance {
			return web.Abort(403)
		}
		salary, err := model.FromRoute[models.HRSalary](r, "salary")
		if err != nil {
			return web.Fail(err)
		}
		if salary.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		return write(r, a, func(ctx context.Context) error {
			return model.Delete(ctx, &salary)
		})
	})
}

// salaryFor returns the salary version in force for a pay month, if the employee has one.
func salaryFor(ctx context.Context, orgID, memberID int64, period string) (models.HRSalary, bool, error) {
	salary, err := model.Query[models.HRSalary]().WhereEq("organization_id", orgID).WhereEq("member_id", memberID).
		Where("effective_from", "<=", period).OrderByDesc("effective_from").First(ctx)
	if db.IsNotFound(err) {
		return salary, false, nil
	}
	return salary, err == nil, err
}

func salarySummaries(ctx context.Context, a access) ([]salarySummary, error) {
	query := model.Query[models.HRSalary]().WhereEq("organization_id", a.organization.ID)
	if !a.finance {
		query = query.WhereEq("member_id", a.member.ID)
	}
	salaries, err := query.OrderBy("member_id").OrderByDesc("effective_from").Get(ctx)
	if err != nil {
		return nil, err
	}
	summaries := make([]salarySummary, 0, len(salaries))
	rulesByMember := make(map[int64]models.PayrollRules)
	for _, salary := range salaries {
		rules, found := rulesByMember[salary.MemberID]
		if !found {
			member, err := model.Find[models.OrganizationMember](ctx, salary.MemberID)
			if err != nil {
				return nil, err
			}
			jurisdiction, err := payrollJurisdiction(ctx, a.organization, member.UserID)
			if err != nil {
				return nil, err
			}
			rules = models.PayrollRulesFor(jurisdiction)
			rulesByMember[salary.MemberID] = rules
		}
		summaries = append(summaries, salarySummary{HRSalary: salary, Breakdown: salary.Breakdown(rules)})
	}
	return summaries, nil
}
