package models

import "time"

// TaxBand taxes the income above the previous band's limit, up to Limit, at Rate percent.
// A zero Limit marks the open-ended top band.
type TaxBand struct {
	Limit int64 `json:"limit"`
	Rate  int64 `json:"rate"`
}

type PayrollRules struct {
	FiscalStartMonth time.Month `json:"fiscal_start_month"`
	Country          string     `json:"country"`
	FiscalYear       string     `json:"fiscal_year"`
	Currency         string     `json:"currency"`
	EmployeeSSFRate  int        `json:"employee_ssf_rate"`
	EmployerSSFRate  int        `json:"employer_ssf_rate"`
	EmployeePFRate   int        `json:"employee_pf_rate"`
	EmployerPFRate   int        `json:"employer_pf_rate"`
	TaxBands         []TaxBand  `json:"tax_bands"`
	// The first band is the 1% social security tax, which SSF contributors do not pay.
	SSFWaivesFirstBand bool `json:"ssf_waives_first_band"`
	// Retirement contributions (SSF, PF, CIT) are deductible up to a third of
	// assessable income and these yearly caps.
	RetirementCapSSF   int64 `json:"retirement_cap_ssf"`
	RetirementCapOther int64 `json:"retirement_cap_other"`
}

// NepalPayroll is the only rule set for now. Rates are hundredths of a percent,
// amounts are paisa, and the bands are those of the Finance Act 2083 (FY 2083/84).
var NepalPayroll = PayrollRules{
	FiscalStartMonth: time.July, Country: "Nepal", FiscalYear: "2083/84", Currency: "NPR",
	EmployeeSSFRate: 1100, EmployerSSFRate: 2000,
	EmployeePFRate: 1000, EmployerPFRate: 1000,
	TaxBands: []TaxBand{
		{Limit: 1_000_000_00, Rate: 1},
		{Limit: 1_500_000_00, Rate: 10},
		{Limit: 2_500_000_00, Rate: 20},
		{Limit: 4_000_000_00, Rate: 27},
		{Rate: 29},
	},
	SSFWaivesFirstBand: true,
	RetirementCapSSF:   500_000_00,
	RetirementCapOther: 300_000_00,
}

// MonthlyTax estimates the tax to withhold each month by projecting the month over a
// full year. assessable is the monthly pay including the employer's fund contributions.
func (rules PayrollRules) MonthlyTax(assessable, retirement int64, inSSF bool) int64 {
	return rules.monthlyTaxWithBonus(assessable, retirement, inSSF, 0)
}

func (rules PayrollRules) monthlyTaxWithBonus(assessable, retirement int64, inSSF bool, bonus int64) int64 {
	income, deduction := assessable*12, retirement*12
	regular := rules.annualTax(income, deduction, inSSF)
	return (regular+6)/12 + rules.annualTax(income+bonus, deduction, inSSF) - regular
}

func (rules PayrollRules) annualTax(income, deduction int64, inSSF bool) int64 {
	limit := rules.RetirementCapOther
	if inSSF {
		limit = rules.RetirementCapSSF
	}
	deduction = min(deduction, limit, income/3)
	taxable := income - deduction
	var tax, floor int64
	for index, band := range rules.TaxBands {
		ceiling := band.Limit
		if ceiling == 0 || ceiling > taxable {
			ceiling = taxable
		}
		if ceiling > floor && !(index == 0 && inSSF && rules.SSFWaivesFirstBand) {
			tax += (ceiling - floor) * band.Rate / 100
		}
		if band.Limit == 0 || band.Limit >= taxable {
			break
		}
		floor = band.Limit
	}
	return tax
}
