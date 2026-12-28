package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"app/actions"
	"app/models"
	"app/tests"
	"go.laravel.com/db"
)

func TestCalendarPreferencesAreScopedToOrganizationAndWorkspace(t *testing.T) {
	client := tests.New(t)
	owner, hr := createHRWorkspace(t, client)
	employee, _ := inviteHREmployee(t, client, owner, hr)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)
	organization := strings.TrimSuffix(hr, "/hr")
	bs := url.Values{"calendar_mode": {"BS"}}
	staff.Patch(organization+"/calendar-preference", bs).AssertStatus(403)
	admin.From(hr).Patch(organization+"/calendar-preference", bs).AssertRedirect(hr)

	admin.Post(organization+"/branches", url.Values{"name": {"Kathmandu calendar branch"}}).AssertRedirect("/organizations")
	branch := findHRRecord[models.Team](t, client, "name", "Kathmandu calendar branch")
	base := fmt.Sprintf("/teams/%d", branch.ID)
	calendar := base + "/calendar?date=2026-12-17"
	admin.Get(calendar).AssertProp("anchor", "2026-12-17").
		AssertProp(fmt.Sprintf("organizationCalendars.%d.mode", *branch.OrganizationID), "BS").
		AssertProp("team.calendar_mode", "")
	staff.Patch(base+"/calendar-preference", bs).AssertStatus(403)
	for _, mode := range []string{"AD", ""} {
		admin.From(calendar).Patch(base+"/calendar-preference", url.Values{"calendar_mode": {mode}}).AssertRedirect(calendar)
		admin.Get(calendar).AssertProp("team.calendar_mode", mode)
	}

	personal, err := actions.CreateTeam(client.Context(), employee.ID, "Personal calendar workspace")
	if err != nil {
		t.Fatal(err)
	}
	personalURL := fmt.Sprintf("/teams/%d", personal.ID)
	admin.Patch(personalURL+"/calendar-preference", bs).AssertStatus(403)
	staff.From(personalURL+"/calendar").Patch(personalURL+"/calendar-preference", bs).AssertRedirect(personalURL + "/calendar")
	staff.Get(personalURL+"/calendar").AssertProp("team.calendar_mode", "BS")
	client.AssertDatabaseHas("teams", db.Values{"id": branch.ID, "calendar_mode": ""})
}
