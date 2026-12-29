package feature_test

import (
	"fmt"
	"net/url"
	"regexp"
	"testing"
	"time"

	"app/database/factories"
	"app/models"
	"app/tests"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"
)

func TestOrganizationHRMembershipAndRoster(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2026, 12, 26, 15, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	outsider := client.Create(factories.User)

	client.NewBrowser().ActingAs(&outsider).Get(path).AssertStatus(404)
	client.NewBrowser().ActingAs(&outsider).Get(path + "/schedule").AssertStatus(404)
	staff.Get("/organizations").AssertProp("organizations.0.name", "Acme HR")
	staff.Post(path+"/shifts", url.Values{"name": {"Day"}}).AssertStatus(403)

	admin.Post(path+"/shifts", url.Values{"name": {"Night"}, "starts_at": {"22:00"}, "ends_at": {"06:00"}}).AssertRedirect(path)
	admin.Post(path+"/shifts", url.Values{"name": {"Morning"}, "starts_at": {"05:00"}, "ends_at": {"13:00"}}).AssertRedirect(path)
	night := findHRRecord[models.HRShift](t, client, "name", "Night")
	morning := findHRRecord[models.HRShift](t, client, "name", "Morning")
	for _, assignment := range []struct {
		day     string
		shiftID int64
	}{{"2026-12-26", night.ID}, {"2026-12-27", morning.ID}} {
		admin.Post(path+"/roster", url.Values{
			"member_id": {fmt.Sprint(member.ID)}, "shift_id": {fmt.Sprint(assignment.shiftID)}, "work_date": {assignment.day},
		}).AssertRedirect(path)
	}
	first := findHRRecord[models.HRRosterEntry](t, client, "work_date", "2026-12-26")
	second := findHRRecord[models.HRRosterEntry](t, client, "work_date", "2026-12-27")
	staff.Get(path+"/schedule").AssertProp("section", "schedule").AssertPropMissing("roster.0")
	admin.Patch(fmt.Sprintf("%s/roster/%d?return_to=%s/schedule", path, first.ID, path), nil).AssertRedirect(path + "/schedule")
	admin.From(path).Patch(fmt.Sprintf("%s/roster/%d", path, second.ID), nil).AssertInvalid("roster")
	staff.Get(path+"/schedule").AssertProp("roster.0.shift_id", night.ID).AssertPropMissing("roster.1")
	admin.Delete(fmt.Sprintf("%s/roster/%d", path, first.ID)).AssertRedirect(path)

	staff.Post(path+"/attendance", nil).AssertRedirect(path)
	staff.From(path).Post(path+"/attendance", nil).AssertInvalid("attendance")
	staff.Get(path).AssertProp("clockedIn", true)
	staff.Patch(path+"/attendance", nil).AssertRedirect(path)
	staff.Get(path).AssertProp("clockedIn", false)
	client.AssertDatabaseCount("hr_attendance_entries", 1)
	attendance := findHRRecord[models.HRAttendanceEntry](t, client, "member_id", member.ID)
	correction := url.Values{
		"clock_in": {"2026-12-26T13:00"}, "clock_out": {"2026-12-26T14:30"}, "reason": {"Corrected clock times"},
	}
	correctionPath := fmt.Sprintf("%s/attendance/%d", path, attendance.ID)
	staff.Patch(correctionPath, correction).AssertStatus(403)
	admin.Patch(correctionPath, correction).AssertRedirect(path)
	client.AssertDatabaseHas("hr_attendance_corrections", db.Values{"entry_id": attendance.ID, "corrected_by": owner.ID})

	admin.Delete(fmt.Sprintf("%s/members/%d", path, member.ID)).AssertRedirect(path)
	staff.Get(path).AssertStatus(404)
	client.AssertDatabaseCount("hr_attendance_entries", 1)
}

func TestHRAdminCanManageHRButOnlyTheOwnerCanGrantAccess(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	admin, _ := inviteOrganizationMember(t, client, owner, path, models.OrganizationHRAdmin)
	browser := client.NewBrowser().ActingAs(&admin)
	browser.Get(path).AssertProp("admin", true).AssertProp("owner", false)
	browser.Post(path+"/shifts", url.Values{
		"name": {"Day"}, "starts_at": {"09:00"}, "ends_at": {"17:00"},
	}).AssertRedirect(path)
	browser.Post(path+"/members", url.Values{"email": {"other@example.com"}, "role": {"hr_admin"}}).AssertStatus(403)
	browser.Patch(path+"/settings", url.Values{"enabled": {"off"}}).AssertStatus(403)
}

func TestOrganizationLeaveReservesBalancesAndCapsCarryover(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2026, 12, 15, 0, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	for _, year := range []string{"2026", "2027"} {
		admin.Post(path+"/leave-policies", url.Values{
			"name": {"Annual leave"}, "year": {year}, "allowance": {"10"}, "carryover_limit": {"3"},
		}).AssertRedirect(path)
	}
	prior := findHRRecord[models.HRLeavePolicy](t, client, "year", 2026)
	staff.Post(path+"/leave-requests", url.Values{
		"policy_id": {fmt.Sprint(prior.ID)}, "starts_on": {"2026-12-16"}, "ends_on": {"2026-12-17"},
	}).AssertRedirect(path)
	request := findHRRecord[models.HRLeaveRequest](t, client, "member_id", member.ID)
	client.AssertDatabaseHas("hr_leave_requests", db.Values{"id": request.ID, "status": "pending", "days": 2})
	admin.Patch(fmt.Sprintf("%s/leave-requests/%d", path, request.ID), url.Values{"status": {"approved"}}).AssertRedirect(path)
	client.TravelTo(time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC))
	staff.Get(path).AssertProp("balances.0.carryover", 3).AssertProp("balances.0.remaining", 13)
	policy := findHRRecord[models.HRLeavePolicy](t, client, "year", 2027)
	staff.Post(path+"/leave-requests", url.Values{
		"policy_id": {fmt.Sprint(policy.ID)}, "starts_on": {"2027-01-04"}, "ends_on": {"2027-01-16"},
	}).AssertRedirect(path)
	staff.Get(path).AssertProp("balances.0.pending", 13).AssertProp("balances.0.remaining", 0)
	staff.From(path).Post(path+"/leave-requests", url.Values{
		"policy_id": {fmt.Sprint(policy.ID)}, "starts_on": {"2027-02-04"}, "ends_on": {"2027-02-04"},
	}).AssertInvalid("ends_on")
}

func TestOrganizationDocumentsArePrivateUntilPublishedAndScopedToEmployee(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("local"))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	coworker, _ := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)

	for _, kind := range []string{"contract", "payslip"} {
		admin.Upload(path+"/documents", url.Values{
			"member_id": {fmt.Sprint(member.ID)}, "kind": {kind}, "title": {"Employee " + kind}, "period": {"2026-12"},
		}, webtest.File{Field: "file", Name: kind + ".pdf", Content: []byte("%PDF-1.4\n%%EOF\n")}).AssertRedirect(path)
		document := findHRRecord[models.HRDocument](t, client, "kind", kind)
		download := fmt.Sprintf("%s/documents/%d", path, document.ID)
		staff.Get(download).AssertStatus(404)
		admin.Patch(download, nil).AssertRedirect(path)
		staff.Get(download).AssertDownload(kind + ".pdf")
		client.NewBrowser().ActingAs(&coworker).Get(download).AssertStatus(404)
		rename := url.Values{"title": {"Updated contract"}}
		if kind == "payslip" {
			admin.Put(download, rename).AssertStatus(404)
			continue
		}
		staff.Put(download, rename).AssertStatus(403)
		admin.Put(download, rename).AssertRedirect(path)
		staff.Get(download).AssertDownload("contract.pdf")
		replacement := "%PDF-1.4\n% replacement\n%%EOF\n"
		admin.Upload(download, url.Values{"_method": {"PUT"}, "title": {"Updated contract"}},
			webtest.File{Field: "file", Name: "replacement.pdf", Content: []byte(replacement)}).AssertRedirect(path)
		staff.Get(download).AssertStatus(404)
		admin.Patch(download, nil).AssertRedirect(path)
		if body := staff.Get(download).AssertDownload("contract.pdf").Body; body != replacement {
			t.Fatal("expected the replacement PDF after resharing the contract")
		}
	}
	staff.Get(path).AssertPropMissing("documents.0.path")
	admin.Patch(path+"/settings", url.Values{"enabled": {"off"}}).AssertRedirect(path)
	document := findHRRecord[models.HRDocument](t, client, "kind", "payslip")
	staff.Get(fmt.Sprintf("%s/documents/%d", path, document.ID)).AssertStatus(404)
}

func createHRWorkspace(t *testing.T, client *laraveltest.Client) (models.User, string) {
	t.Helper()
	owner := client.Create(factories.User)
	admin := client.NewBrowser().ActingAs(&owner)
	admin.Post("/organizations", url.Values{"name": {"Acme HR"}}).AssertRedirect("/organizations")
	org := findHRRecord[models.Organization](t, client, "owner_id", owner.ID)
	path := fmt.Sprintf("/organizations/%d/hr", org.ID)
	admin.Get(path).AssertInertia("Organizations/HR").AssertProp("organization.hr_enabled", false)
	admin.Patch(path+"/settings", url.Values{"enabled": {"on"}}).AssertRedirect(path)
	return owner, path
}

func inviteHREmployee(t *testing.T, client *laraveltest.Client, owner models.User, path string) (models.User, models.OrganizationMember) {
	t.Helper()
	return inviteOrganizationMember(t, client, owner, path, models.OrganizationEmployee)
}

func inviteOrganizationMember(t *testing.T, client *laraveltest.Client, owner models.User, path, role string) (models.User, models.OrganizationMember) {
	t.Helper()
	employee := client.Create(factories.User.State(factories.Unverified))
	admin := client.NewBrowser().ActingAs(&owner)
	invitePage := admin.Post(path+"/members", url.Values{
		"email": {employee.Email}, "role": {role}, "job_title": {"Developer"},
	}).AssertRedirect(path)
	invitation := regexp.MustCompile(`/organization-invitations/[0-9a-f]{64}`).
		FindString(invitePage.Body)
	if invitation == "" {
		t.Fatal("expected a one-time invitation URL")
	}
	admin.Get(invitation).AssertStatus(404)
	client.NewBrowser().ActingAs(&employee).Get(path).AssertStatus(404)
	staff := client.NewBrowser()
	staff.Get(invitation).AssertRedirect("/login")
	staff.Post("/login", url.Values{"email": {employee.Email}, "password": {"password"}}).AssertRedirect(invitation)
	staff.Get(invitation).AssertInertia("Organizations/AcceptInvitation")
	staff.Post(invitation, nil).AssertRedirect(path)
	staff.Post(invitation, nil).AssertStatus(404)
	return employee, findHRRecord[models.OrganizationMember](t, client, "user_id", employee.ID)
}

func findHRRecord[T any](t *testing.T, client *laraveltest.Client, column string, value any) T {
	t.Helper()
	record, err := model.Query[T]().WhereEq(column, value).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	return record
}

func TestEmployeeProfileShowsPunctualityAndIsPrivate(t *testing.T) {
	client := tests.New(t)
	now := time.Date(2027, 2, 12, 12, 0, 0, 0, time.UTC)
	client.TravelTo(now)
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	coworker, _ := inviteHREmployee(t, client, owner, path)
	ctx := client.Context()
	shift := models.HRShift{OrganizationID: member.OrganizationID, Name: "Morning", StartsAt: "09:00", EndsAt: "17:00"}
	if err := model.Create(ctx, &shift); err != nil {
		t.Fatal(err)
	}
	for offset, punch := range map[int]string{1: "09:03", 2: "09:40"} {
		day := now.AddDate(0, 0, -offset)
		if err := model.Create(ctx, &models.HRRosterEntry{
			OrganizationID: member.OrganizationID, MemberID: member.ID, ShiftID: shift.ID, WorkDate: day.Format(time.DateOnly), Published: true,
		}); err != nil {
			t.Fatal(err)
		}
		in, _ := time.Parse(time.DateOnly+" 15:04", day.Format(time.DateOnly)+" "+punch)
		out := in.Add(8 * time.Hour)
		if err := model.Create(ctx, &models.HRAttendanceEntry{OrganizationID: member.OrganizationID, MemberID: member.ID, ClockedInAt: in, ClockedOutAt: &out}); err != nil {
			t.Fatal(err)
		}
	}
	if err := model.Create(ctx, &models.HRRosterEntry{
		OrganizationID: member.OrganizationID, MemberID: member.ID, ShiftID: shift.ID, WorkDate: now.AddDate(0, 0, -3).Format(time.DateOnly), Published: true,
	}); err != nil {
		t.Fatal(err)
	}

	profile := fmt.Sprintf("%s/employees/%d", path, member.ID)
	client.NewBrowser().ActingAs(&owner).Get(profile).AssertInertia("Organizations/Employee").
		AssertProp("employee.name", employee.Name).
		AssertProp("punctuality.scheduled", 3).AssertProp("punctuality.on_time", 1).
		AssertProp("punctuality.late", 1).AssertProp("punctuality.average_late", 40).
		AssertProp("punctuality.absent", 1).AssertProp("punctuality.recent.1.status", "late").
		AssertProp("punctuality.hours.11.week", "2027-02-08").AssertProp("punctuality.hours.11.value", 16).
		AssertProp("performance.completed", 0).AssertProp("performance.weekly.11.value", 0)
	client.NewBrowser().ActingAs(&employee).Get(profile).AssertInertia("Organizations/Employee").AssertProp("admin", false)
	client.NewBrowser().ActingAs(&coworker).Get(profile).AssertStatus(404)

	salary := url.Values{"member_id": {fmt.Sprint(member.ID)}, "effective_from": {"2026-08"}, "currency": {"NPR"}, "base_salary": {"50000"}}
	client.NewBrowser().ActingAs(&owner).Post(path+"/salaries?return_to="+url.QueryEscape(profile), salary).AssertRedirect(profile)
	client.NewBrowser().ActingAs(&owner).Post(path+"/salaries?return_to="+url.QueryEscape("https://example.com/"), salary).AssertRedirect(path)
}

func TestSupervisorsShapeTheOrganizationHierarchy(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	lead, leadMember := inviteHREmployee(t, client, owner, path)
	_, reportMember := inviteHREmployee(t, client, owner, path)
	boss := findHRRecord[models.OrganizationMember](t, client, "user_id", owner.ID)
	chart := path + "/hierarchy"
	supervisor := func(member models.OrganizationMember) string {
		return fmt.Sprintf("%s/members/%d/supervisor", path, member.ID)
	}

	admin := client.NewBrowser().ActingAs(&owner)
	admin.Put(supervisor(leadMember), url.Values{"supervisor_id": {fmt.Sprint(boss.ID)}}).AssertRedirect(chart)
	admin.Put(supervisor(reportMember), url.Values{"supervisor_id": {fmt.Sprint(leadMember.ID)}}).AssertRedirect(chart)
	admin.Get(chart).AssertInertia("Organizations/Hierarchy").
		AssertProp("people.0.supervisor_id", nil).
		AssertProp("people.1.supervisor_id", boss.ID).
		AssertProp("people.2.supervisor_id", leadMember.ID)

	admin.Put(supervisor(leadMember), url.Values{"supervisor_id": {fmt.Sprint(leadMember.ID)}}).AssertInvalid("supervisor_id")
	admin.Put(supervisor(boss), url.Values{"supervisor_id": {fmt.Sprint(reportMember.ID)}}).AssertInvalid("supervisor_id")

	staff := client.NewBrowser().ActingAs(&lead)
	staff.Get(chart).AssertInertia("Organizations/Hierarchy").AssertProp("admin", false)
	staff.Put(supervisor(reportMember), url.Values{"supervisor_id": {""}}).AssertStatus(403)

	admin.Put(supervisor(reportMember), url.Values{"supervisor_id": {""}}).AssertRedirect(chart)
	client.AssertDatabaseHas("organization_members", db.Values{"id": reportMember.ID, "supervisor_id": nil})
}

func TestSupervisorsSeeTheirStaffWithoutPay(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	lead, leadMember := inviteHREmployee(t, client, owner, path)
	_, reportMember := inviteHREmployee(t, client, owner, path)
	peer, _ := inviteHREmployee(t, client, owner, path)
	profile := fmt.Sprintf("%s/employees/%d", path, reportMember.ID)

	client.NewBrowser().ActingAs(&lead).Get(profile).AssertStatus(404)
	client.NewBrowser().ActingAs(&owner).Put(
		fmt.Sprintf("%s/members/%d/supervisor", path, reportMember.ID), url.Values{"supervisor_id": {fmt.Sprint(leadMember.ID)}},
	).AssertRedirect(path + "/hierarchy")

	client.NewBrowser().ActingAs(&lead).Get(profile).AssertInertia("Organizations/Employee").
		AssertProp("sections.0", "overview").AssertProp("sections.1", "attendance").AssertPropMissing("sections.2").
		AssertPropMissing("salaries.0")
	client.NewBrowser().ActingAs(&peer).Get(profile).AssertStatus(404)
}

func TestAdminAndFinanceRolesSplitWhatHRStaffCanDo(t *testing.T) {
	client := tests.New(t)
	owner, path := createHRWorkspace(t, client)
	accountant, _ := inviteHREmployee(t, client, owner, path)
	manager, _ := inviteHREmployee(t, client, owner, path)
	_, staffMember := inviteHREmployee(t, client, owner, path)
	boss := client.NewBrowser().ActingAs(&owner)
	person := func(user models.User) string { return fmt.Sprintf("%s/people/%d", path, user.ID) }
	boss.Put(person(accountant), url.Values{"role": {models.OrganizationFinance}}).AssertRedirect("/dashboard")
	boss.Put(person(manager), url.Values{"role": {models.OrganizationAdmin}}).AssertRedirect("/dashboard")
	shift := url.Values{"name": {"Day"}, "starts_at": {"09:00"}, "ends_at": {"17:00"}}

	finance := client.NewBrowser().ActingAs(&accountant)
	finance.Get(path).AssertProp("finance", true).AssertProp("admin", false).AssertProp("members.3.id", staffMember.ID)
	finance.Get(path + "/loans").AssertProp("admin", true)
	finance.Get(fmt.Sprintf("%s/employees/%d", path, staffMember.ID)).
		AssertProp("sections.0", "salary").AssertPropMissing("sections.1")
	finance.Post(path+"/shifts", shift).AssertStatus(403)
	finance.Put(person(manager), url.Values{"role": {models.OrganizationEmployee}}).AssertStatus(403)

	admin := client.NewBrowser().ActingAs(&manager)
	admin.Post(path+"/shifts", shift).AssertRedirect(path)
	admin.Put(person(accountant), url.Values{"role": {models.OrganizationHRAdmin}}).AssertRedirect("/dashboard")
	admin.Put(person(owner), url.Values{"role": {models.OrganizationEmployee}}).AssertStatus(403)
	admin.Patch(path+"/settings", url.Values{"enabled": {"off"}}).AssertStatus(403)
}
