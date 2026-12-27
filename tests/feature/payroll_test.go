package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"app/models"
	"app/tests"
	"go.laravel.com/db"
)

func TestPayrollCalculatesExactAmountsAndPublishesPrivatePDF(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	coworker, _ := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	payroll := path + "/payroll"
	export := path + "/payroll-export?period=2026-12"
	form := url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2026-12"}, "currency": {"NPR"},
		"base_pay": {"50000.10"}, "overtime_pay": {"4000.19"}, "allowances": {"3000.20"},
		"bonuses": {"1000.01"}, "unpaid_leave": {"250.20"}, "tax_withheld": {"1400"},
		"other_deductions": {"200.01"},
	}
	staff.Post(payroll, form).AssertStatus(403)
	admin.Post(payroll, form).AssertRedirect(path)
	entry := findHRRecord[models.HRPayrollEntry](t, client, "member_id", member.ID)
	admin.Get(path).AssertProp("payroll.0.gross_pay", 5800050).
		AssertProp("payroll.0.deductions", 185021).AssertProp("payroll.0.net_pay", 5615029)
	staff.Get(path).AssertPropMissing("payroll.0")
	download := fmt.Sprintf("%s/%d", payroll, entry.ID)
	filename := fmt.Sprintf("payslip-2026-12-%d.pdf", entry.ID)
	staff.Get(download).AssertStatus(404)
	admin.Get(download).AssertDownload(filename)
	draftExport := admin.Get(export).AssertDownload("payroll-2026-12.csv")
	if strings.Contains(draftExport.Body, "56150.29") {
		t.Fatal("draft payroll appeared in the published register")
	}
	form.Set("bonuses", "1500.01")
	admin.Post(payroll, form).AssertRedirect(path).AssertProp("payroll.0.net_pay", 5665029)
	client.AssertDatabaseCount("hr_payroll_entries", 1)

	admin.Patch(download, nil).AssertRedirect(path)
	staff.Get(path).AssertProp("payroll.0.net_pay", 5665029)
	pdf := staff.Get(download).AssertDownload(filename).
		AssertHeader("Content-Type", "application/pdf").AssertHeader("Cache-Control", "private, no-store")
	if !strings.HasPrefix(pdf.Body, "%PDF-") || !strings.HasSuffix(strings.TrimSpace(pdf.Body), "%%EOF") {
		t.Fatal("expected a complete PDF")
	}
	client.NewBrowser().ActingAs(&coworker).Get(download).AssertStatus(404)
	staff.Get(export).AssertStatus(403)
	publishedExport := admin.Get(export).AssertDownload("payroll-2026-12.csv")
	if !strings.Contains(publishedExport.Body, "56650.29") {
		t.Fatal("published payroll was missing from the monthly register")
	}
	form.Set("base_pay", "60000")
	admin.From(path).Post(payroll, form).AssertInvalid("period")
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": entry.ID, "base_pay": int64(5000010)})
}

func TestPayrollRejectsInvalidAmountsAndForeignEmployees(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	_, member := inviteHREmployee(t, client, owner, path)
	otherOwner, otherPath := createHRWorkspace(t, client)
	_, foreign := inviteHREmployee(t, client, otherOwner, otherPath)
	admin := client.NewBrowser().ActingAs(&owner).From(path)
	form := url.Values{"member_id": {fmt.Sprint(member.ID)}, "period": {"2026-12"}, "currency": {"NPR"}, "base_pay": {"1.001"}}
	admin.Post(path+"/payroll", form).AssertInvalid("base_pay")
	form.Set("base_pay", "100")
	form.Set("tax_withheld", "100.01")
	admin.Post(path+"/payroll", form).AssertInvalid("other_deductions")
	form.Set("tax_withheld", "10")
	form.Set("member_id", fmt.Sprint(foreign.ID))
	admin.Post(path+"/payroll", form).AssertInvalid("member_id")
	client.AssertDatabaseCount("hr_payroll_entries", 0)
}
