package models

import (
	"testing"
	"time"
)

func TestIndiaFiscalYearStartsInApril(t *testing.T) {
	rules := PayrollRulesFor(PayrollIndia)
	for period, want := range map[string]string{"2027-03": "2026-04", "2027-04": "2027-04"} {
		month, err := time.Parse("2006-01", period)
		if err != nil {
			t.Fatal(err)
		}
		if got := rules.FiscalStart(month).Format("2006-01"); got != want {
			t.Errorf("fiscal year for %s starts %s, want %s", period, got, want)
		}
	}
}
