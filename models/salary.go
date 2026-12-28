package models

import (
	"time"

	"go.laravel.com/db"
)

// HRSalary is one version of an employee's monthly pay. The version whose
// EffectiveFrom month is the latest one not after a pay month applies to it.
type HRSalary struct {
	ID              int64                  `json:"id"`
	OrganizationID  int64                  `json:"-"`
	MemberID        int64                  `json:"member_id"`
	SetBy           *int64                 `json:"-"`
	EffectiveFrom   string                 `json:"effective_from"`
	Currency        string                 `json:"currency"`
	BaseSalary      int64                  `json:"base_salary"`
	Allowances      int64                  `json:"allowances"`
	AllowanceItems  db.JSON[[]PayrollItem] `json:"allowance_items"`
	EmployeeSSFRate int                    `json:"employee_ssf_rate"`
	EmployerSSFRate int                    `json:"employer_ssf_rate"`
	EmployeePFRate  int                    `json:"employee_pf_rate"`
	EmployerPFRate  int                    `json:"employer_pf_rate"`
	CIT             int64                  `json:"cit"`
	CreatedAt       time.Time              `json:"-"`
	UpdatedAt       time.Time              `json:"-"`
}

// SalaryBreakdown holds monthly amounts in minor units.
type SalaryBreakdown struct {
	Base        int64 `json:"base"`
	Allowances  int64 `json:"allowances"`
	Gross       int64 `json:"gross"`
	EmployeeSSF int64 `json:"employee_ssf"`
	EmployeePF  int64 `json:"employee_pf"`
	CIT         int64 `json:"cit"`
	Tax         int64 `json:"tax"`
	Net         int64 `json:"net"`
	EmployerSSF int64 `json:"employer_ssf"`
	EmployerPF  int64 `json:"employer_pf"`
	CTC         int64 `json:"ctc"`
}

func (s HRSalary) Breakdown(rules PayrollRules) SalaryBreakdown {
	b := SalaryBreakdown{
		Base: s.BaseSalary, Allowances: s.Allowances, Gross: s.BaseSalary + s.Allowances, CIT: s.CIT,
		EmployeeSSF: share(s.BaseSalary, s.EmployeeSSFRate), EmployerSSF: share(s.BaseSalary, s.EmployerSSFRate),
		EmployeePF: share(s.BaseSalary, s.EmployeePFRate), EmployerPF: share(s.BaseSalary, s.EmployerPFRate),
	}
	b.CTC = b.Gross + b.EmployerSSF + b.EmployerPF
	if s.Currency == rules.Currency && len(rules.TaxBands) > 0 {
		retirement := b.EmployeeSSF + b.EmployerSSF + b.EmployeePF + b.EmployerPF + b.CIT
		b.Tax = rules.MonthlyTax(b.CTC, retirement, s.EmployeeSSFRate > 0)
	}
	b.Net = b.Gross - b.EmployeeSSF - b.EmployeePF - b.CIT - b.Tax
	return b
}

// share applies a rate in hundredths of a percent, rounding to the nearest minor unit.
func share(amount int64, rate int) int64 {
	return (amount*int64(rate) + 5000) / 10000
}
