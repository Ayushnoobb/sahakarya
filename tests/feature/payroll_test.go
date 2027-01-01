package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"app/database/factories"
	"app/models"
	"app/services"
	"app/tests"
	"go.laravel.com/db"
	"go.laravel.com/model"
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

func TestPayrollRunDraftsTheMonthFromEachEmployeesLastPayroll(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	_, unpaid := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	runs := path + "/payroll-runs"
	admin.Post(path+"/payroll", url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2026-11"}, "currency": {"USD"},
		"base_pay": {"50000"}, "overtime_pay": {"4000"}, "allowances": {"3000"}, "bonuses": {"1000"},
		"tax_withheld": {"1400"}, "employee_ssf": {"500"}, "employer_ssf": {"900"},
	}).AssertRedirect(path)

	client.NewBrowser().ActingAs(&employee).Post(runs, url.Values{"period": {"2026-12"}}).AssertStatus(403)
	admin.From(path).Post(runs, url.Values{"period": {"2026-11"}}).AssertInvalid("period")
	admin.Post(runs, url.Values{"period": {"2026-12"}}).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2026-12", "currency": "USD", "base_pay": int64(5000000),
		"allowances": int64(300000), "tax_withheld": int64(140000), "employee_ssf": int64(50000),
		"employer_ssf": int64(90000), "overtime_pay": int64(0), "bonuses": int64(0), "published_at": nil,
	})
	client.AssertDatabaseMissing("hr_payroll_entries", db.Values{"member_id": unpaid.ID})
	admin.From(path).Post(runs, url.Values{"period": {"2026-12"}}).AssertInvalid("period")
	client.AssertDatabaseCount("hr_payroll_entries", 2)
}

func TestSalaryVersionsBreakDownPayAndFeedThePayrollRun(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	salaries := path + "/salaries"
	form := url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "effective_from": {"2026-08"}, "currency": {"NPR"},
		"base_salary": {"100000"}, "allowances": {"10000"}, "employee_ssf_rate": {"11"}, "employer_ssf_rate": {"20"},
		"allowance_items[0][name]": {"Housing"}, "allowance_items[0][amount]": {"30000"},
		"allowance_items[1][name]": {"Transport"}, "allowance_items[1][amount]": {"10000"},
		"cit": {"5000"},
	}
	staff.Post(salaries, form).AssertStatus(403)
	admin.From(path).Post(salaries, url.Values{"member_id": form["member_id"], "effective_from": {"2026-08"}, "currency": {"NPR"}, "base_salary": {"0"}}).AssertInvalid("base_salary")
	admin.Post(salaries, form).AssertRedirect(path)

	// Yearly: CTC 2,040,000 less 432,000 of SSF and CIT leaves 1,608,000 taxable.
	// SSF waives the first band, so tax is 10% of 500,000 plus 20% of 108,000 = 71,600.
	admin.Get(path).AssertProp("salaries.0.breakdown.gross", 15000000).
		AssertProp("salaries.0.allowance_items.0.name", "Housing").
		AssertProp("salaries.0.breakdown.ctc", 17000000).
		AssertProp("salaries.0.breakdown.employee_ssf", 1100000).
		AssertProp("salaries.0.breakdown.tax", 596667).
		AssertProp("salaries.0.breakdown.net", 12803333).
		AssertProp("payrollRules.fiscal_year", "2083/84")
	staff.Get(path).AssertProp("salaries.0.breakdown.ctc", 17000000)

	form.Set("effective_from", "2026-12")
	form.Set("base_salary", "120000")
	admin.Post(salaries, form).AssertRedirect(path)
	client.AssertDatabaseCount("hr_salaries", 2)
	admin.Post(path+"/payroll-runs", url.Values{"period": {"2026-11"}}).AssertRedirect(path)
	admin.Post(path+"/payroll-runs", url.Values{"period": {"2026-12"}}).AssertRedirect(path)
	admin.Get(path).AssertProp("payroll.0.allowance_items.1.name", "Transport")
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2026-11", "base_pay": int64(10000000), "allowances": int64(5000000),
		"employee_ssf": int64(1100000), "employer_ssf": int64(2000000), "employee_cit": int64(500000), "tax_withheld": int64(596667),
	})
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"member_id": member.ID, "period": "2026-12", "base_pay": int64(12000000)})

	latest := findHRRecord[models.HRSalary](t, client, "effective_from", "2026-12")
	staff.Delete(fmt.Sprintf("%s/%d", salaries, latest.ID)).AssertStatus(403)
	admin.Delete(fmt.Sprintf("%s/%d", salaries, latest.ID)).AssertRedirect(path)
	client.AssertDatabaseCount("hr_salaries", 1)
}

func TestPayrollRunCreatesDraftsForSelectedEmployeesWithOptionalBonus(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	_, selected := inviteHREmployee(t, client, owner, path)
	_, omitted := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)

	for _, member := range []models.OrganizationMember{selected, omitted} {
		admin.Post(path+"/salaries", url.Values{
			"member_id": {fmt.Sprint(member.ID)}, "effective_from": {"2027-01"}, "currency": {"USD"},
			"base_salary": {"1000"}, "allowances": {"200"}, "employer_pf_rate": {"10"},
		}).AssertRedirect(path)
	}
	run := path + "/payroll-runs"
	admin.From(path).Post(run, url.Values{"selection": {"selected"}, "period": {"2027-01"}}).AssertInvalid("member_ids")
	for _, example := range []struct {
		period, basis, value string
		expected             int64
	}{
		{"2027-01", "basic", "10.01", 10010},
		{"2027-02", "gross", "10", 12000},
		{"2027-03", "ctc", "10", 13000},
		{"2027-04", "custom", "25.50", 2550},
	} {
		admin.Post(run, url.Values{
			"selection": {"selected"}, "member_ids[]": {fmt.Sprint(selected.ID)}, "period": {example.period},
			"bonus_name": {"Performance bonus"}, "bonus_basis": {example.basis}, "bonus_value": {example.value},
		}).AssertRedirect(path)
		entry := findHRRecord[models.HRPayrollEntry](t, client, "period", example.period)
		if entry.MemberID != selected.ID || entry.Bonuses != example.expected || len(entry.BonusItems.V) != 1 ||
			entry.BonusItems.V[0].Name != "Performance bonus" || entry.BonusItems.V[0].Amount != example.expected {
			t.Fatalf("unexpected payroll or bonus for %s: member=%d amount=%d items=%v", example.basis, entry.MemberID, entry.Bonuses, entry.BonusItems.V)
		}
	}
	client.AssertDatabaseCount("hr_payroll_entries", 4)
	admin.Post(run, url.Values{
		"selection": {"selected"}, "member_ids[]": {fmt.Sprint(selected.ID), fmt.Sprint(omitted.ID)}, "period": {"2027-04"},
	}).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"member_id": omitted.ID, "period": "2027-04", "bonuses": 0})
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"member_id": selected.ID, "period": "2027-04", "bonuses": int64(2550)})

	entries, err := model.Query[models.HRPayrollEntry]().WhereEq("period", "2027-04").OrderBy("id").Get(client.Context())
	if err != nil || len(entries) != 2 {
		t.Fatalf("expected two April drafts, got %d: %v", len(entries), err)
	}
	publish := path + "/payroll-publications"
	admin.From(path).Post(publish, url.Values{"payroll_ids[]": {fmt.Sprint(entries[0].ID), "999999"}}).AssertInvalid("payroll_ids")
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": entries[0].ID, "published_at": nil})
	admin.Post(publish, url.Values{"payroll_ids[]": {fmt.Sprint(entries[0].ID), fmt.Sprint(entries[1].ID)}}).AssertRedirect(path)
	for _, entry := range entries {
		published, err := model.Find[models.HRPayrollEntry](client.Context(), entry.ID)
		if err != nil || published.PublishedAt == nil {
			t.Fatalf("expected selected draft %d to be published: %v", entry.ID, err)
		}
	}
}

func TestPayrollEstimatesBonusTaxOnlyInTheBonusMonth(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	_, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	form := url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2026-11"}, "currency": {"NPR"},
		"base_pay": {"72000"}, "allowances": {"48000"}, "employee_ssf": {"7920"}, "employer_ssf": {"14400"},
		"bonus_items[0][name]": {"Festival bonus"}, "bonus_items[0][amount]": {"72000"},
	}
	admin.Post(path+"/payroll", form).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2026-11", "tax_withheld": int64(1007467),
	})
	entry := findHRRecord[models.HRPayrollEntry](t, client, "period", "2026-11")
	payslip := fmt.Sprintf("%s/payroll/%d", path, entry.ID)
	regenerate := payslip + "/regenerate"
	form.Set("tax_withheld", "2874.67")
	admin.Post(path+"/payroll", form).AssertRedirect(path)
	admin.Post(regenerate, nil).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"id": entry.ID, "bonuses": int64(7200000), "tax_withheld": int64(1007467),
	})
	admin.Patch(payslip, nil).AssertRedirect(path)
	admin.From(path).Post(regenerate, nil).AssertInvalid("period")

	run := path + "/payroll-runs"
	selected := url.Values{"selection": {"selected"}, "member_ids[]": {fmt.Sprint(member.ID)}, "period": {"2026-12"}}
	admin.Post(run, selected).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2026-12", "tax_withheld": int64(287467),
	})
	selected.Set("period", "2027-01")
	selected.Set("bonus_name", "Performance bonus")
	selected.Set("bonus_basis", "custom")
	selected.Set("bonus_value", "72000")
	admin.Post(run, selected).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2027-01", "tax_withheld": int64(1007467),
	})
	december := findHRRecord[models.HRPayrollEntry](t, client, "period", "2026-12")
	january := findHRRecord[models.HRPayrollEntry](t, client, "period", "2027-01")
	for _, draft := range []*models.HRPayrollEntry{&december, &january} {
		draft.TaxWithheld = 0
		if err := model.Save(client.Context(), draft); err != nil {
			t.Fatal(err)
		}
	}
	bulk := path + "/payroll-regenerations"
	admin.From(path).Post(bulk, url.Values{
		"payroll_ids[]": {fmt.Sprint(december.ID), fmt.Sprint(entry.ID)},
	}).AssertInvalid("period")
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": december.ID, "tax_withheld": 0})
	admin.Post(bulk, url.Values{
		"payroll_ids[]": {fmt.Sprint(december.ID), fmt.Sprint(january.ID)},
	}).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": december.ID, "tax_withheld": int64(287467)})
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": january.ID, "tax_withheld": int64(1007467)})

}

func TestPayrollSpreadsMissedBonusTaxAcrossRemainingFiscalMonths(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	_, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	payroll := path + "/payroll"
	form := url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2026-11"}, "currency": {"NPR"},
		"base_pay": {"72000"}, "allowances": {"48000"}, "employee_ssf": {"7920"}, "employer_ssf": {"14400"},
		"bonuses": {"72000"}, "tax_withheld": {"2874.67"},
	}
	admin.Post(payroll, form).AssertRedirect(path)
	november := findHRRecord[models.HRPayrollEntry](t, client, "period", "2026-11")
	form.Del("bonuses")
	form.Set("period", "2026-12")
	admin.Post(payroll, form).AssertRedirect(path)
	admin.Patch(fmt.Sprintf("%s/%d", payroll, november.ID), nil).AssertRedirect(path)

	for period, catchup := range map[string]int64{"2027-01": 120000, "2027-06": 720000, "2027-07": 0} {
		form.Set("period", period)
		admin.Post(payroll, form).AssertRedirect(path)
		client.AssertDatabaseHas("hr_payroll_entries", db.Values{
			"member_id": member.ID, "period": period, "tax_catchup": catchup,
		})
	}

	december := findHRRecord[models.HRPayrollEntry](t, client, "period", "2026-12")
	decemberURL := fmt.Sprintf("%s/%d", payroll, december.ID)
	admin.From(path).Patch(decemberURL, nil).AssertInvalid("tax_withheld")
	for range 2 {
		admin.Post(decemberURL+"/regenerate", nil).AssertRedirect(path)
		client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": december.ID, "tax_catchup": int64(102858)})
	}
	admin.Patch(decemberURL, nil).AssertRedirect(path)

	for month := 1; month <= 6; month++ {
		period := fmt.Sprintf("2027-%02d", month)
		form.Set("period", period)
		admin.Post(payroll, form).AssertRedirect(path)
		entry := findHRRecord[models.HRPayrollEntry](t, client, "period", period)
		client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": entry.ID, "tax_catchup": int64(102857)})
		admin.Patch(fmt.Sprintf("%s/%d", payroll, entry.ID), nil).AssertRedirect(path)
	}
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{"id": november.ID, "tax_withheld": int64(287467)})
}

func TestPayrollJurisdictionUsesOrganizationDefaultAndBranchOverride(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	orgURL := strings.TrimSuffix(path, "/hr")
	platformUser := client.Create(factories.User)
	services.From(client.Context()).SuperAdminUserIDs = []int64{platformUser.ID}
	platform := client.NewBrowser().ActingAs(&platformUser)
	detail := "/platform-admin" + orgURL
	settings := detail + "/payroll-jurisdiction"
	client.Get("/platform-admin/organizations").AssertRedirect("/login")
	admin.Get("/platform-admin/organizations").AssertStatus(403)
	admin.Patch(settings, url.Values{"payroll_jurisdiction": {"IN"}}).AssertStatus(403)
	admin.Patch(orgURL+"/payroll-jurisdiction", url.Values{"payroll_jurisdiction": {"IN"}}).AssertStatus(404)
	platform.Get("/platform-admin/organizations").AssertProp("organizations.data.0.name", "Acme HR")
	platform.Get("/platform-admin/individuals").AssertRedirect("/platform-admin/users?kind=individual")
	platform.Get("/platform-admin/users").AssertProp("platformAdmin", true).AssertPropMissing("users.data.0.password")
	client.NewBrowser().ActingAs(&employee).Patch(settings, url.Values{
		"payroll_jurisdiction": {"IN"},
	}).AssertStatus(403)
	platform.Patch(settings, url.Values{"payroll_jurisdiction": {"IN"}}).AssertRedirect(detail)

	form := url.Values{
		"member_id": {fmt.Sprint(member.ID)}, "period": {"2026-11"}, "currency": {"NPR"},
		"base_pay": {"72000"}, "allowances": {"48000"}, "employee_ssf": {"7920"}, "employer_ssf": {"14400"},
		"bonuses": {"72000"},
	}
	admin.Post(path+"/payroll", form).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2026-11", "payroll_jurisdiction": "IN", "tax_withheld": 0,
	})
	admin.Post(orgURL+"/branches", url.Values{"name": {"Kathmandu branch"}}).AssertRedirect("/organizations")
	branch := findHRRecord[models.Team](t, client, "name", "Kathmandu branch")
	if err := model.Create(client.Context(), &models.TeamMembership{TeamID: branch.ID, UserID: employee.ID}); err != nil {
		t.Fatal(err)
	}
	branchSettings := url.Values{"branch_id": {fmt.Sprint(branch.ID)}, "payroll_jurisdiction": {"NP"}}
	platform.Patch(settings, branchSettings).AssertRedirect(detail)
	form.Set("period", "2026-12")
	admin.Post(path+"/payroll", form).AssertRedirect(path)
	client.AssertDatabaseHas("hr_payroll_entries", db.Values{
		"member_id": member.ID, "period": "2026-12", "payroll_jurisdiction": "NP", "tax_withheld": int64(1007467),
	})
	branchSettings.Set("payroll_jurisdiction", "")
	platform.Patch(settings, branchSettings).AssertRedirect(detail)
	client.AssertDatabaseHas("teams", db.Values{"id": branch.ID, "payroll_jurisdiction": ""})
}
