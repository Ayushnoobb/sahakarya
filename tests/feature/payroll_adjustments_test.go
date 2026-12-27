package feature_test

import (
	"fmt"
	"net/url"
	"testing"
	"time"

	"app/models"
	"app/tests"
	"go.laravel.com/db"
	"go.laravel.com/model"
)

func TestMonthlyExcessLeaveIsDeductedInChosenInstallments(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 6, 30, 0, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	payroll := path + "/payroll"

	admin.Post(path+"/leave-policies", url.Values{
		"name": {"Monthly leave"}, "year": {"2027"}, "allowance_period": {"month"}, "allowance": {"1"}, "deduct_excess": {"yes"},
	}).AssertRedirect(path)
	policy := findHRRecord[models.HRLeavePolicy](t, client, "name", "Monthly leave")
	for _, dates := range [][2]string{{"2027-01-10", "2027-01-10"}, {"2027-02-10", "2027-02-12"}} {
		staff.Post(path+"/leave-requests", url.Values{
			"policy_id": {fmt.Sprint(policy.ID)}, "starts_on": {dates[0]}, "ends_on": {dates[1]},
		}).AssertRedirect(path)
		request := findHRRecord[models.HRLeaveRequest](t, client, "starts_on", dates[0])
		admin.Patch(fmt.Sprintf("%s/leave-requests/%d", path, request.ID), url.Values{"status": {"approved"}}).AssertRedirect(path)
	}

	for _, month := range []struct {
		period, deferValue string
		due                int64
	}{
		{"2027-02", "yes", 0}, {"2027-03", "", 6667}, {"2027-04", "", 6667}, {"2027-05", "", 6666}, {"2027-06", "", 0},
	} {
		admin.Post(payroll, url.Values{
			"member_id": {fmt.Sprint(member.ID)}, "period": {month.period}, "currency": {"NPR"},
			"base_pay": {"3100"}, "leave_installments": {"3"}, "defer_excess_leave": {month.deferValue},
		}).AssertRedirect(path)
		entry := findHRRecord[models.HRPayrollEntry](t, client, "period", month.period)
		if entry.ExcessLeaveDeduction != month.due {
			t.Fatalf("%s excess deduction = %d, want %d", month.period, entry.ExcessLeaveDeduction, month.due)
		}
		admin.Patch(fmt.Sprintf("%s/%d", payroll, entry.ID), nil).AssertRedirect(path)
	}
	plan := findHRRecord[models.HRPayrollEntry](t, client, "period", "2027-03")
	if plan.NewLeaveTotal != 20000 || len(plan.NewLeaveDates.V) != 2 {
		t.Fatalf("unexpected scheduled deduction: %d over %d excess days", plan.NewLeaveTotal, len(plan.NewLeaveDates.V))
	}
	request := findHRRecord[models.HRLeaveRequest](t, client, "starts_on", "2027-02-10")
	admin.From(path).Patch(fmt.Sprintf("%s/leave-requests/%d", path, request.ID), url.Values{"status": {"cancelled"}}).AssertInvalid("leave")
}

func TestAnnualExcessLeaveAndPayrollContributions(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 4, 30, 0, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)

	admin.Post(path+"/leave-policies", url.Values{
		"name": {"Annual leave"}, "year": {"2027"}, "allowance": {"1"},
	}).AssertRedirect(path)
	policy := findHRRecord[models.HRLeavePolicy](t, client, "name", "Annual leave")
	admin.Patch(fmt.Sprintf("%s/leave-policies/%d", path, policy.ID), url.Values{"deduct_excess": {"yes"}}).AssertRedirect(path)
	for _, day := range []string{"2027-01-10", "2027-02-10"} {
		staff.Post(path+"/leave-requests", url.Values{
			"policy_id": {fmt.Sprint(policy.ID)}, "starts_on": {day}, "ends_on": {day},
		}).AssertRedirect(path)
		request := findHRRecord[models.HRLeaveRequest](t, client, "starts_on", day)
		admin.Patch(fmt.Sprintf("%s/leave-requests/%d", path, request.ID), url.Values{"status": {"approved"}}).AssertRedirect(path)
	}
	admin.Post(path+"/payroll", url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2027-04"}, "currency": {"NPR"},
		"base_pay": {"3000.01"}, "employee_ssf": {"10.02"}, "employee_pf": {"20.03"},
		"employer_ssf": {"40.01"}, "employer_pf": {"51.02"},
		"bonus_items[0][name]": {"Festival bonus"}, "bonus_items[0][amount]": {"1000.04"},
		"bonus_items[1][name]": {"Performance bonus"}, "bonus_items[1][amount]": {"10.05"},
	}).AssertRedirect(path).AssertProp("payroll.0.gross_pay", 401010).
		AssertProp("payroll.0.deductions", 13005).AssertProp("payroll.0.net_pay", 388005).
		AssertProp("payroll.0.bonus_items.0.name", "Festival bonus").
		AssertProp("payroll.0.excess_leave_deduction", 10000)
	entry := findHRRecord[models.HRPayrollEntry](t, client, "period", "2027-04")
	admin.Patch(fmt.Sprintf("%s/payroll/%d", path, entry.ID), nil).AssertRedirect(path)
	admin.Get(fmt.Sprintf("%s/payroll/%d", path, entry.ID)).AssertDownload(fmt.Sprintf("payslip-2027-04-%d.pdf", entry.ID))
}

func TestSalaryAndAdvancePaymentRegister(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 4, 30, 0, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	other, _ := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	payments := path + "/payments"

	admin.Post(path+"/payroll", url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2027-04"}, "currency": {"NPR"}, "base_pay": {"500"},
	}).AssertRedirect(path)
	entry := findHRRecord[models.HRPayrollEntry](t, client, "period", "2027-04")
	salary := url.Values{
		"payroll_id": {fmt.Sprint(entry.ID)}, "amount": {"200.01"}, "paid_on": {"2027-04-30"},
		"method": {"bank_transfer"}, "reference": {"salary-1"},
	}
	admin.From(path).Post(payments, salary).AssertInvalid("payroll_id")
	admin.Patch(fmt.Sprintf("%s/payroll/%d", path, entry.ID), nil).AssertRedirect(path)
	staff.Post(payments, salary).AssertStatus(403)
	admin.Post(payments, salary).AssertRedirect(path)
	admin.Post(payments, salary).AssertRedirect(path)
	salary.Set("amount", "300")
	salary.Set("reference", "salary-2")
	admin.From(path).Post(payments, salary).AssertInvalid("amount")
	salary.Set("amount", "299.99")
	admin.Post(payments, salary).AssertRedirect(path)

	admin.Post(payments, url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "amount": {"75"}, "paid_on": {"2027-04-30"}, "currency": {"NPR"},
		"method": {"cash"}, "reference": {"advance-1"},
	}).AssertRedirect(path)
	client.AssertDatabaseCount("hr_payments", 3)
	client.AssertDatabaseHas("hr_payments", db.Values{"kind": "advance", "payroll_id": nil, "amount": 7500})
	staff.Get(path).AssertProp("payments.0.kind", "advance")
	client.NewBrowser().ActingAs(&other).Get(path).AssertPropMissing("payments.0")
	saved, err := model.Find[models.HRPayrollEntry](client.Context(), entry.ID)
	if err != nil || saved.NetPay() != 50000 {
		t.Fatalf("payment recording changed the payslip: net %d, error %v", saved.NetPay(), err)
	}
}
