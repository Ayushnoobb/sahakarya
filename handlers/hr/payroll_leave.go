package hr

import (
	"context"
	"slices"
	"strings"
	"time"

	"app/models"
	"go.laravel.com/model"
)

func publishedPayroll(ctx context.Context, orgID, memberID int64) ([]models.HRPayrollEntry, error) {
	return model.Query[models.HRPayrollEntry]().WhereEq("organization_id", orgID).
		WhereEq("member_id", memberID).WhereNotNull("published_at").Get(ctx)
}

func calculatePayrollDeductions(ctx context.Context, pay *models.HRPayrollEntry) error {
	month, err := time.Parse("2006-01", pay.Period)
	if err != nil {
		return err
	}
	history, err := publishedPayroll(ctx, pay.OrganizationID, pay.MemberID)
	if err != nil {
		return err
	}
	charged := make(map[models.PayrollLeaveDay]bool)
	publishedMonths := make(map[string]bool)
	pay.NewLeaveDates.V = nil
	pay.NewLeaveTotal, pay.ExcessLeaveDeduction = 0, 0
	for _, entry := range history {
		publishedMonths[entry.Period] = true
		for _, day := range entry.NewLeaveDates.V {
			charged[day] = true
		}
		first, err := time.Parse("2006-01", entry.Period)
		if err != nil {
			return err
		}
		offset := (month.Year()-first.Year())*12 + int(month.Month()-first.Month())
		if entry.NewLeaveTotal != 0 && offset > 0 && offset < entry.LeaveInstallments {
			if entry.Currency != pay.Currency {
				return invalid("currency", "Use the currency of the scheduled leave deductions.")
			}
			pay.ExcessLeaveDeduction += installmentAmount(entry.NewLeaveTotal, entry.LeaveInstallments, offset)
		}
	}
	if !pay.DeferExcessLeave {
		lastDay := month.AddDate(0, 1, -1)
		days, err := outstandingLeave(ctx, *pay, lastDay, charged)
		if err != nil {
			return err
		}
		pay.NewLeaveDates.V = days
		if len(days) > 0 {
			if pay.BasePay == 0 {
				return invalid("base_pay", "Enter base pay to price outstanding excess leave, or defer the new deduction.")
			}
			for i := 1; i < pay.LeaveInstallments; i++ {
				if publishedMonths[month.AddDate(0, i, 0).Format("2006-01")] {
					return invalid("leave_installments", "An installment would fall in a month with a published payslip.")
				}
			}
			divisor := int64(lastDay.Day())
			pay.NewLeaveTotal = (pay.BasePay*int64(len(days)) + divisor/2) / divisor
			pay.ExcessLeaveDeduction += installmentAmount(pay.NewLeaveTotal, pay.LeaveInstallments, 0)
		}
	}
	pay.TaxCatchup, pay.LoanDeduction = 0, 0
	if pay.NetPay() < 0 {
		return invalid("leave_installments", "Deductions exceed gross pay. Split or defer new excess leave, or review the other deductions.")
	}
	if rules := models.PayrollRulesFor(pay.PayrollJurisdiction); pay.Currency == rules.Currency && len(rules.TaxBands) > 0 {
		balance := outstandingBonusTax(*pay, history, rules.FiscalStart(month))
		yearEnd := rules.FiscalStart(month).AddDate(1, 0, 0)
		remaining := 0
		for period := month; period.Before(yearEnd); period = period.AddDate(0, 1, 0) {
			if !publishedMonths[period.Format("2006-01")] {
				remaining++
			}
		}
		if remaining > 0 {
			pay.TaxCatchup = min(pay.NetPay(), installmentAmount(balance, remaining, 0))
		}
	}
	_, loanDeduction, err := loanInstallments(ctx, *pay)
	if err != nil {
		return err
	}
	pay.LoanDeduction = loanDeduction
	return nil
}

func outstandingBonusTax(pay models.HRPayrollEntry, history []models.HRPayrollEntry, start time.Time) int64 {
	fiscalStart := start.Format("2006-01")
	nextFiscalStart := start.AddDate(1, 0, 0).Format("2006-01")
	var missed, collected int64
	for _, entry := range history {
		if entry.Currency != pay.Currency || entry.PayrollJurisdiction != pay.PayrollJurisdiction || entry.Period < fiscalStart || entry.Period >= nextFiscalStart {
			continue
		}
		collected += entry.TaxCatchup
		if entry.Period >= pay.Period || entry.Bonuses == 0 {
			continue
		}
		expected := entry.EstimatedTax(entry.Bonuses)
		bonusTax := expected - entry.EstimatedTax(0)
		missed += min(bonusTax, max(0, expected-entry.TaxWithheld))
	}
	return max(0, missed-collected)
}

func installmentAmount(total int64, count, index int) int64 {
	amount := total / int64(count)
	if int64(index) < total%int64(count) {
		amount++
	}
	return amount
}

func outstandingLeave(ctx context.Context, pay models.HRPayrollEntry, through time.Time, charged map[models.PayrollLeaveDay]bool) ([]models.PayrollLeaveDay, error) {
	policies, err := model.Query[models.HRLeavePolicy]().WhereEq("organization_id", pay.OrganizationID).
		WhereEq("deduct_excess", true).Where("year", "<=", through.Year()).Get(ctx)
	if err != nil {
		return nil, err
	}
	if len(policies) == 0 {
		return nil, nil
	}

	policyIDs := make([]int64, 0, len(policies))
	policyByID := make(map[int64]models.HRLeavePolicy, len(policies))
	allowances := make(map[int64]int, len(policies))
	for _, policy := range policies {
		carryover, err := leaveCarryover(ctx, pay.MemberID, policy)
		if err != nil {
			return nil, err
		}
		policyIDs = append(policyIDs, policy.ID)
		policyByID[policy.ID] = policy
		allowances[policy.ID] = policy.Allowance + carryover
	}

	requests, err := model.Query[models.HRLeaveRequest]().WhereEq("organization_id", pay.OrganizationID).
		WhereEq("member_id", pay.MemberID).WhereEq("status", "approved").WhereIn("policy_id", policyIDs).
		Where("starts_on", "<=", through.Format(time.DateOnly)).OrderBy("starts_on").OrderBy("id").Get(ctx)
	if err != nil {
		return nil, err
	}
	type bucket struct {
		policyID int64
		month    time.Month
	}
	used := make(map[bucket]int)
	var days []models.PayrollLeaveDay
	for _, request := range requests {
		start, err := time.Parse(time.DateOnly, request.StartsOn)
		if err != nil {
			return nil, err
		}
		end, err := time.Parse(time.DateOnly, request.EndsOn)
		if err != nil {
			return nil, err
		}
		for day := start; !day.After(end) && !day.After(through); day = day.AddDate(0, 0, 1) {
			key := bucket{policyID: request.PolicyID}
			if policyByID[request.PolicyID].AllowancePeriod == "month" {
				key.month = day.Month()
			}
			used[key]++
			excess := models.PayrollLeaveDay{Date: day.Format(time.DateOnly), PolicyID: request.PolicyID}
			if used[key] > allowances[request.PolicyID] && !charged[excess] {
				days = append(days, excess)
			}
		}
	}
	return days, nil
}

func checkPayrollLeaveLock(ctx context.Context, request models.HRLeaveRequest, policy models.HRLeavePolicy) error {
	history, err := publishedPayroll(ctx, request.OrganizationID, request.MemberID)
	if err != nil {
		return err
	}
	for _, entry := range history {
		for _, day := range entry.NewLeaveDates.V {
			if day.PolicyID != policy.ID || day.Date < request.StartsOn {
				continue
			}
			if policy.AllowancePeriod == "month" && !strings.HasPrefix(day.Date, request.StartsOn[:7]) {
				continue
			}
			return invalid("leave", "This change would alter leave already included in published payroll.")
		}
	}
	return nil
}

func payrollLeaveUnchanged(before, after models.HRPayrollEntry) bool {
	return before.NewLeaveTotal == after.NewLeaveTotal && before.ExcessLeaveDeduction == after.ExcessLeaveDeduction &&
		slices.Equal(before.NewLeaveDates.V, after.NewLeaveDates.V)
}
