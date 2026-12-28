package models

import (
	"time"

	"go.laravel.com/db"
)

type PayrollItem struct {
	Name   string `json:"name"`
	Amount int64  `json:"amount"`
}

type PayrollLeaveDay struct {
	Date     string `json:"date"`
	PolicyID int64  `json:"policy_id"`
}

type HRPayrollEntry struct {
	PayrollJurisdiction  string                     `json:"payroll_jurisdiction" db:",default"`
	ID                   int64                      `json:"id"`
	OrganizationID       int64                      `json:"-"`
	MemberID             int64                      `json:"member_id"`
	Period               string                     `json:"period"`
	Currency             string                     `json:"currency"`
	OrganizationName     string                     `json:"-"`
	EmployeeName         string                     `json:"employee_name"`
	JobTitle             string                     `json:"-"`
	BasePay              int64                      `json:"base_pay"`
	OvertimePay          int64                      `json:"overtime_pay"`
	Allowances           int64                      `json:"allowances"`
	AllowanceItems       db.JSON[[]PayrollItem]     `json:"allowance_items"`
	Bonuses              int64                      `json:"bonuses"`
	BonusItems           db.JSON[[]PayrollItem]     `json:"bonus_items"`
	NewLeaveDates        db.JSON[[]PayrollLeaveDay] `json:"new_leave_dates"`
	NewLeaveTotal        int64                      `json:"new_leave_total"`
	ExcessLeaveDeduction int64                      `json:"excess_leave_deduction"`
	LeaveInstallments    int                        `json:"leave_installments"`
	DeferExcessLeave     bool                       `json:"defer_excess_leave"`
	EmployeeSSF          int64                      `json:"employee_ssf"`
	EmployeePF           int64                      `json:"employee_pf"`
	EmployeeCIT          int64                      `json:"employee_cit"`
	EmployerSSF          int64                      `json:"employer_ssf"`
	EmployerPF           int64                      `json:"employer_pf"`
	UnpaidLeave          int64                      `json:"unpaid_leave"`
	TaxWithheld          int64                      `json:"tax_withheld"`
	LoanDeduction        int64                      `json:"loan_deduction"`
	TaxCatchup           int64                      `json:"tax_catchup"`
	OtherDeductions      int64                      `json:"other_deductions"`
	PublishedAt          *time.Time                 `json:"published_at"`
	PublishedBy          *int64                     `json:"-"`
	CreatedAt            time.Time                  `json:"-"`
	UpdatedAt            time.Time                  `json:"-"`
}

func (p HRPayrollEntry) EstimatedTax(bonus int64) int64 {
	rules := PayrollRulesFor(p.PayrollJurisdiction)
	if p.Currency != rules.Currency || len(rules.TaxBands) == 0 {
		return 0
	}
	assessable := p.BasePay + p.Allowances + p.EmployerSSF + p.EmployerPF
	retirement := p.EmployeeSSF + p.EmployerSSF + p.EmployeePF + p.EmployerPF + p.EmployeeCIT
	return rules.monthlyTaxWithBonus(assessable, retirement, p.EmployeeSSF > 0, bonus)
}

func (p HRPayrollEntry) GrossPay() int64 {
	return p.BasePay + p.OvertimePay + p.Allowances + p.Bonuses
}

func (p HRPayrollEntry) Deductions() int64 {
	return p.UnpaidLeave + p.ExcessLeaveDeduction + p.TaxWithheld + p.TaxCatchup + p.LoanDeduction + p.OtherDeductions + p.EmployeeSSF + p.EmployeePF + p.EmployeeCIT
}

func (p HRPayrollEntry) NetPay() int64 {
	return p.GrossPay() - p.Deductions()
}
