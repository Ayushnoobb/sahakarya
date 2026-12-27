package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"app/database/factories"
	"app/models"
	"app/tests"
	"go.laravel.com/db"
	"go.laravel.com/factory"
	"go.laravel.com/model"
)

func TestOrganizationOwnersCanCreateMultipleWorkspaces(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	browser := client.ActingAs(&owner)

	browser.From("/organizations").Post("/organizations", url.Values{"name": {"   "}}).AssertInvalid("name")
	browser.Post("/organizations", url.Values{"name": {"  Acme  "}}).AssertRedirect("/organizations")
	organization, err := model.Query[models.Organization]().WhereEq("owner_id", owner.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseHas("organizations", db.Values{"id": organization.ID, "attendance_networks": nil})
	browser.Get(fmt.Sprintf("/teams/new?organization_id=%d", organization.ID)).
		AssertInertia("Teams/Create").
		AssertProp("organizations.0.name", "Acme").
		AssertProp("selectedOrganizationId", organization.ID)

	for _, name := range []string{"Design", "Engineering"} {
		browser.Post("/teams", url.Values{
			"name": {name}, "organization_id": {fmt.Sprint(organization.ID)},
		}).AssertRedirect("/dashboard")
		client.AssertDatabaseHas("teams", db.Values{"name": name, "organization_id": organization.ID, "owner_id": owner.ID})
	}
	browser.Post("/teams", url.Values{"name": {"Personal"}, "organization_id": {"0"}}).AssertRedirect("/dashboard")
	client.AssertDatabaseHas("teams", db.Values{"name": "Personal", "organization_id": nil})
	browser.Get("/organizations").AssertInertia("Organizations/Index").
		AssertProp("organizations.0.name", "Acme")
	design, err := model.Query[models.Team]().WhereEq("name", "Design").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	browser.Get("/organizations").AssertProp("workspaces.0.name", "Design").
		AssertProp(fmt.Sprintf("memberCounts.%d", design.ID), 1)
}

func TestOtherUsersCannotCreateWorkspacesUnderAnOrganization(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	outsider := client.Create(factories.User)
	organization := client.Create(factories.Organization.State(func(_ *factory.Faker, organization *models.Organization) {
		organization.OwnerID = owner.ID
	}))

	client.Get("/organizations").AssertRedirect("/login")
	browser := client.ActingAs(&outsider)
	browser.Get("/teams/new").AssertInertia("Teams/Create").AssertPropMissing("organizations.0")
	browser.Get("/organizations").AssertInertia("Organizations/Index").AssertPropMissing("organizations.0")
	browser.Post("/teams", url.Values{
		"name": {"Unauthorized"}, "organization_id": {fmt.Sprint(organization.ID)},
	}).AssertStatus(404)
	client.AssertDatabaseCount("teams", 0)
}

func TestOrganizationMembersCannotCreateAnotherOrganizationAndHRAdminsCanAddBranches(t *testing.T) {
	client := tests.New(t)
	owner, hrPath := createHRWorkspace(t, client)
	admin, _ := inviteOrganizationMember(t, client, owner, hrPath, models.OrganizationHRAdmin)
	employee, _ := inviteHREmployee(t, client, owner, hrPath)
	organization := findHRRecord[models.Organization](t, client, "owner_id", owner.ID)
	branches := fmt.Sprintf("/organizations/%d/branches", organization.ID)
	for _, user := range []models.User{owner, admin, employee} {
		client.NewBrowser().ActingAs(&user).From("/organizations").
			Post("/organizations", url.Values{"name": {"Second organization"}}).AssertInvalid("name")
	}
	client.NewBrowser().ActingAs(&employee).Post(branches, url.Values{"name": {"Forbidden"}}).AssertStatus(404)
	browser := client.NewBrowser().ActingAs(&admin)
	browser.Post(branches, url.Values{"name": {"Kathmandu"}}).AssertRedirect("/organizations")
	branch := findHRRecord[models.Team](t, client, "name", "Kathmandu")
	client.AssertDatabaseHas("teams", db.Values{"id": branch.ID, "organization_id": organization.ID, "owner_id": owner.ID})
	client.AssertDatabaseHas("team_memberships", db.Values{"team_id": branch.ID, "user_id": admin.ID})
	browser.Get("/organizations").AssertProp("workspaces.0.name", "Kathmandu")
	client.AssertDatabaseCount("organizations", 1)
}

func TestSidebarOffersHROnlyToOrganizationPeople(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	individual := client.Create(factories.User)

	browser := client.NewBrowser().ActingAs(&owner)
	browser.Post("/organizations", url.Values{"name": {"Acme"}}).AssertRedirect("/organizations")
	browser.Get("/organizations").AssertProp("hrDesk.name", "Acme").AssertProp("hrDesk.admin", true).AssertProp("hrDesk.enabled", false)
	client.NewBrowser().ActingAs(&individual).Get("/organizations").AssertPropMissing("hrDesk")
}
