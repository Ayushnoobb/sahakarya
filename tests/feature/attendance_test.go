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

func TestOfficeNetworkRestrictionAppliesToPunchesAndBreaks(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 2, 12, 9, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, _ := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	punch := path + "/attendance"
	network := punch + "/network"

	staff.Patch(network, url.Values{"restricted": {"on"}, "networks": {"203.0.113.0/24"}}).AssertStatus(403)
	admin.From(path).Patch(network, url.Values{"restricted": {"on"}, "networks": {"0.0.0.0/0"}}).AssertInvalid("networks")
	admin.From(path).Patch(network, url.Values{"restricted": {"on"}, "networks": {"127.0.0.1"}}).AssertInvalid("networks")
	admin.Patch(network, url.Values{"restricted": {"on"}, "networks": {"203.0.113.0/24\n2001:db8:1::9"}}).AssertRedirect(path)

	remote := staff.WithIP("198.51.100.8").WithHeader("X-Forwarded-For", "203.0.113.50").From(path)
	remote.Get(path).AssertProp("canPunch", false).AssertPropMissing("attendanceNetworks")
	remote.Post(punch, nil).AssertInvalid("attendance")
	office := staff.WithIP("203.0.113.50").From(path)
	office.Post(punch, nil).AssertRedirect(path)
	remote.Post(punch+"/break", nil).AssertInvalid("attendance")

	client.Travel(3 * time.Hour)
	office.Post(punch+"/break", nil).AssertRedirect(path).AssertProp("onBreak", true)
	office.Post(punch+"/break", nil).AssertInvalid("attendance")
	office.Patch(punch, nil).AssertInvalid("attendance")
	client.Travel(30 * time.Minute)
	remote.Patch(punch+"/break", nil).AssertInvalid("attendance")
	office.Patch(punch+"/break", nil).AssertRedirect(path).AssertProp("onBreak", false)
	client.Travel(4 * time.Hour)
	remote.Patch(punch, nil).AssertInvalid("attendance")
	staff.WithIP("2001:db8:1::9").Patch(punch, nil).AssertRedirect(path).AssertProp("clockedIn", false)

	client.AssertDatabaseCount("hr_attendance_breaks", 1)
	office.Get(path).AssertProp("attendanceBreaks.0.started_at", "2027-02-12T12:00:00Z").
		AssertProp("attendanceBreaks.0.ended_at", "2027-02-12T12:30:00Z")
	admin.Patch(network, url.Values{"restricted": {"off"}}).AssertRedirect(path)
	remote.Post(punch, nil).AssertRedirect(path)
}

func TestEmployeesCanRequestAttendanceAndBreakAdjustments(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 2, 12, 18, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	other, _ := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee).WithIP("198.51.100.8")
	requests := path + "/attendance-adjustments"
	admin.Patch(path+"/attendance/network", url.Values{"restricted": {"on"}, "networks": {"203.0.113.0/24"}}).AssertRedirect(path)

	input := url.Values{
		"clock_in": {"2027-02-12T09:00"}, "clock_out": {"2027-02-12T17:00"}, "reason": {"Missed both punches"},
		"breaks[0][start]": {"2027-02-12T12:00"}, "breaks[0][end]": {"2027-02-12T12:30"},
	}
	staff.Post(requests, input).AssertRedirect(path)
	proposal := findHRRecord[models.HRAttendanceAdjustment](t, client, "member_id", member.ID)
	review := fmt.Sprintf("%s/%d", requests, proposal.ID)
	staff.Patch(review, url.Values{"status": {"approved"}}).AssertStatus(403)
	otherBrowser := client.NewBrowser().ActingAs(&other)
	otherBrowser.Get(path).AssertPropMissing("attendanceAdjustments.0")
	otherBrowser.Patch(review, url.Values{"status": {"approved"}}).AssertStatus(404)
	client.AssertDatabaseCount("hr_attendance_entries", 0)
	admin.Patch(review, url.Values{"status": {"approved"}}).AssertRedirect(path)
	entry := findHRRecord[models.HRAttendanceEntry](t, client, "member_id", member.ID)
	staff.Get(path).AssertProp("attendanceAdjustments.0.status", "approved").
		AssertProp("attendanceBreaks.0.ended_at", "2027-02-12T12:30:00Z")

	input.Set("entry_id", fmt.Sprint(entry.ID))
	input.Set("replace_breaks", "yes")
	input.Set("clock_out", "2027-02-12T17:30")
	input.Set("breaks[0][end]", "2027-02-12T12:45")
	staff.Post(requests, input).AssertRedirect(path)
	edit := findHRRecord[models.HRAttendanceAdjustment](t, client, "status", "pending")
	admin.Patch(fmt.Sprintf("%s/%d", requests, edit.ID), url.Values{"status": {"approved"}}).AssertRedirect(path)
	client.AssertDatabaseHas("hr_attendance_corrections", db.Values{"entry_id": entry.ID, "corrected_by": owner.ID})
	client.AssertDatabaseCount("hr_attendance_breaks", 1)
	staff.Get(path).AssertProp("attendance.0.clocked_out_at", "2027-02-12T17:30:00Z").
		AssertProp("attendanceBreaks.0.ended_at", "2027-02-12T12:45:00Z")
}

func TestAttendanceReviewCannotOverwriteNewPunches(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 2, 12, 9, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	admin := client.NewBrowser().ActingAs(&owner).From(path)
	staff := client.NewBrowser().ActingAs(&employee)
	staff.Post(path+"/attendance", nil).AssertRedirect(path)
	entry := findHRRecord[models.HRAttendanceEntry](t, client, "member_id", member.ID)

	client.Travel(8 * time.Hour)
	staff.Post(path+"/attendance-adjustments", url.Values{
		"entry_id": {fmt.Sprint(entry.ID)}, "clock_in": {"2027-02-12T08:45"}, "clock_out": {"2027-02-12T17:00"}, "reason": {"Earlier start"},
	}).AssertRedirect(path)
	proposal := findHRRecord[models.HRAttendanceAdjustment](t, client, "member_id", member.ID)
	staff.Patch(path+"/attendance", nil).AssertRedirect(path)
	review := fmt.Sprintf("%s/attendance-adjustments/%d", path, proposal.ID)
	admin.Patch(review, url.Values{"status": {"approved"}}).AssertInvalid("attendance_adjustment")
	staff.Patch(review, url.Values{"status": {"withdrawn"}}).AssertRedirect(path)
	client.AssertDatabaseCount("hr_attendance_corrections", 0)
}
