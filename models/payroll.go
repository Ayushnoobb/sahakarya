package models

import (
	"time"

	"go.laravel.com/db"
)

type PayrollBonus struct {
	Name   string `json:"name"`
	Amount int64  `json:"amount"`
}

type PayrollLeaveDay struct {
	Date     string `json:"date"`
	PolicyID int64  `json:"policy_id"`
}

type HRPayrollEntry struct {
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
	Bonuses              int64                      `json:"bonuses"`
	BonusItems           db.JSON[[]PayrollBonus]    `json:"bonus_items"`
	NewLeaveDates        db.JSON[[]PayrollLeaveDay] `json:"new_leave_dates"`
	NewLeaveTotal        int64                      `json:"new_leave_total"`
	ExcessLeaveDeduction int64                      `json:"excess_leave_deduction"`
	LeaveInstallments    int                        `json:"leave_installments"`
	DeferExcessLeave     bool                       `json:"defer_excess_leave"`
	EmployeeSSF          int64                      `json:"employee_ssf"`
	EmployeePF           int64                      `json:"employee_pf"`
	EmployerSSF          int64                      `json:"employer_ssf"`
	EmployerPF           int64                      `json:"employer_pf"`
	UnpaidLeave          int64                      `json:"unpaid_leave"`
	TaxWithheld          int64                      `json:"tax_withheld"`
	OtherDeductions      int64                      `json:"other_deductions"`
	PublishedAt          *time.Time                 `json:"published_at"`
	PublishedBy          *int64                     `json:"-"`
	CreatedAt            time.Time                  `json:"-"`
	UpdatedAt            time.Time                  `json:"-"`
}

func (p HRPayrollEntry) GrossPay() int64 {
	return p.BasePay + p.OvertimePay + p.Allowances + p.Bonuses
}

func (p HRPayrollEntry) Deductions() int64 {
	return p.UnpaidLeave + p.ExcessLeaveDeduction + p.TaxWithheld + p.OtherDeductions + p.EmployeeSSF + p.EmployeePF
}

func (p HRPayrollEntry) NetPay() int64 {
	return p.GrossPay() - p.Deductions()
}
