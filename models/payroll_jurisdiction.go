package models

import "time"

const (
	PayrollNepal = "NP"
	PayrollIndia = "IN"
)

func PayrollRulesFor(jurisdiction string) PayrollRules {
	if jurisdiction == PayrollIndia {
		return PayrollRules{Country: "India", Currency: "INR", FiscalStartMonth: time.April}
	}
	return NepalPayroll
}

// July payroll is assigned by month end because pay periods are Gregorian months.
func (rules PayrollRules) FiscalStart(month time.Time) time.Time {
	year := month.Year()
	if month.Month() < rules.FiscalStartMonth {
		year--
	}
	return time.Date(year, rules.FiscalStartMonth, 1, 0, 0, 0, 0, time.UTC)
}
