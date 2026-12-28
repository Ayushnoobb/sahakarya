package feature_test

import (
	"fmt"
	"net/url"
	"testing"
	"time"

	"app/models"
	"app/tests"
	"go.laravel.com/db"
)

func TestEmployeeLoanRepaymentsAndPayroll(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2026, 12, 28, 12, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	coworker, _ := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	loans := path + "/loans"
	form := url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "currency": {"NPR"}, "principal": {"10000"},
		"monthly_installment": {"4000"}, "paid_on": {"2026-12-01"}, "first_period": {"2026-12"}, "reference": {"LOAN-1"},
	}
	staff.Post(loans, form).AssertStatus(403)
	admin.Post(loans, form).AssertRedirect(loans)
	loan := findHRRecord[models.HRLoan](t, client, "reference", "LOAN-1")
	staff.Get(loans).AssertProp("loans.0.balance", 1000000)
	client.NewBrowser().ActingAs(&coworker).Get(loans).AssertPropMissing("loans.0")

	direct := fmt.Sprintf("%s/%d/repayments", loans, loan.ID)
	repayment := url.Values{"amount": {"3000"}, "paid_on": {"2026-12-15"}, "reference": {"DIRECT-1"}}
	for range 2 {
		admin.Post(direct, repayment).AssertRedirect(loans)
	}
	admin.Get(loans).AssertProp("loans.0.balance", 700000)
	admin.From(loans).Post(direct, url.Values{
		"amount": {"8000"}, "paid_on": {"2026-12-15"}, "reference": {"DIRECT-2"},
	}).AssertInvalid("amount")

	for _, payMonth := range []struct {
		period    string
		deduction int64
		balance   int64
	}{{"2026-12", 400000, 300000}, {"2027-01", 300000, 0}, {"2027-02", 0, 0}} {
		admin.Post(path+"/payroll", url.Values{
			"member_id": {fmt.Sprint(member.ID)}, "period": {payMonth.period}, "currency": {"NPR"}, "base_pay": {"50000"},
		}).AssertRedirect(path)
		entry := findHRRecord[models.HRPayrollEntry](t, client, "period", payMonth.period)
		client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": entry.ID, "loan_deduction": payMonth.deduction})
		admin.Get(loans).AssertProp("loans.0.balance", payMonth.deduction+payMonth.balance)
		payslip := fmt.Sprintf("%s/payroll/%d", path, entry.ID)
		admin.Patch(payslip, nil).AssertRedirect(path)
		admin.Patch(payslip, nil).AssertRedirect(path)
		admin.Get(loans).AssertProp("loans.0.balance", payMonth.balance)
	}
	client.AssertDatabaseCount("hr_loan_repayments", 3)
}

func TestEmployeeReimbursementReviewAndPayment(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2026, 12, 28, 12, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	coworker, other := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	claims := path + "/reimbursements"
	form := url.Values{
		"member_id": {fmt.Sprint(other.ID)}, "currency": {"NPR"},
		"amount": {"1250.50"}, "expense_on": {"2026-12-20"}, "description": {"Client visit taxi"},
	}
	staff.Post(claims, form).AssertStatus(403)
	form.Del("member_id")
	staff.Post(claims, form).AssertRedirect(claims)
	claim := findHRRecord[models.HRReimbursement](t, client, "member_id", member.ID)
	update := fmt.Sprintf("%s/%d", claims, claim.ID)
	client.NewBrowser().ActingAs(&coworker).Get(claims).AssertPropMissing("reimbursements.0")
	staff.Get(claims).AssertProp("reimbursements.0.status", "pending")
	staff.Patch(update, url.Values{"status": {"approved"}}).AssertStatus(403)
	payment := url.Values{"status": {"paid"}, "paid_on": {"2026-12-28"}, "reference": {"EXP-1"}}
	admin.From(claims).Patch(update, payment).AssertInvalid("status")
	admin.Patch(update, url.Values{"status": {"approved"}}).AssertRedirect(claims)
	admin.Patch(update, payment).AssertRedirect(claims)
	staff.Get(claims).AssertProp("reimbursements.0.status", "paid").
		AssertProp("reimbursements.0.payment_reference", "EXP-1").AssertProp("reimbursements.0.amount", 125050)
}
