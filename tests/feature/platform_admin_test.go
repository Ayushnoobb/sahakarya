package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/models"
	"app/services"
	"app/tests"
	"fmt"
	"net/url"
	"testing"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
)

// platformAdmin signs in someone who runs the platform.
func platformAdmin(client *laraveltest.Client) (models.User, *laraveltest.Client) {
	admin := client.Create(factories.User)
	services.From(client.Context()).SuperAdminUserIDs = []int64{admin.ID}
	return admin, client.NewBrowser().ActingAs(&admin)
}

func planNamed(t *testing.T, client *laraveltest.Client, name string) models.Plan {
	t.Helper()
	plan, err := model.Query[models.Plan]().WhereEq("name", name).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	return plan
}

func TestPlansDecideWhatAnOrganizationCanOpenAndHold(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	team := branchOf(t, client, owner, "Sales")
	organization, err := model.Find[models.Organization](client.Context(), *team.OrganizationID)
	if err != nil {
		t.Fatal(err)
	}
	_, admin := platformAdmin(client)
	member := client.NewBrowser().ActingAs(&owner)
	base := fmt.Sprintf("/teams/%d", team.ID)
	detail := fmt.Sprintf("/platform-admin/organizations/%d", organization.ID)

	member.Get("/platform-admin").AssertStatus(403)
	member.Get("/platform-admin/plans").AssertStatus(403)
	member.PostJSON("/platform-admin/plans", map[string]any{"name": "Sneaky", "audience": "organization", "currency": "NPR"}).AssertStatus(403)
	member.PutJSON(detail+"/plan", map[string]any{"plan_id": 0}).AssertStatus(403)
	member.Get(base + "/leads").AssertOK().AssertInertia("LeadStages/Show")
	member.Get("/dashboard").AssertProp(fmt.Sprintf("teamModules.%d.4", team.ID), "leads")

	admin.Get("/platform-admin/plans").AssertOK().AssertInertia("PlatformAdmin/Plans").AssertProp("plans.0.name", "Standard").
		AssertProp("plans.0.is_default", true).AssertProp(fmt.Sprintf("accounts.%d", planNamed(t, client, "Standard").ID), 1)
	admin.PostJSON("/platform-admin/plans", map[string]any{"name": "", "audience": "team", "currency": "RS"}).AssertInvalid("name", "audience", "currency")
	admin.PostJSON("/platform-admin/plans", map[string]any{
		"name": "Starter", "audience": "organization", "currency": "npr", "price_monthly": 1500, "modules": []string{"chat", "calendar"},
		"highlights": []string{" Email support "}, "max_workspaces": 1, "max_projects": 1, "max_members": 1, "is_active": true,
	}).AssertRedirect("/platform-admin/plans")
	starter := planNamed(t, client, "Starter")
	client.AssertDatabaseHas("plans", db.Values{"id": starter.ID, "currency": "NPR", "price_monthly": 1500, "is_default": false})
	admin.PostJSON("/platform-admin/plans", map[string]any{"name": "starter", "audience": "organization", "currency": "NPR"}).AssertInvalid("name")
	admin.Get("/platform-admin/plans").AssertProp("plans.1.highlights.0", "Email support").AssertPropMissing("plans.1.highlights.1")

	personal, err := model.Query[models.Plan]().WhereEq("audience", models.PlanForIndividuals).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	admin.PutJSON(detail+"/plan", map[string]any{"plan_id": personal.ID}).AssertInvalid("plan_id")
	admin.PutJSON(detail+"/plan", map[string]any{"plan_id": starter.ID, "expires_on": "2020-01-01"}).AssertInvalid("expires_on")
	admin.PutJSON(detail+"/plan", map[string]any{"plan_id": starter.ID, "note": "INV-7"}).AssertRedirect(detail)
	admin.Get(detail).AssertOK().AssertInertia("PlatformAdmin/Organization").AssertProp("plan.name", "Starter").
		AssertProp("planNote", "INV-7").AssertProp("usage.branches", 1).AssertProp("usage.people", 1).AssertProp("owner.email", owner.Email)
	admin.Get("/platform-admin/organizations?plan="+fmt.Sprint(starter.ID)).AssertProp("organizations.data.0.name", organization.Name)
	admin.Get("/platform-admin/organizations?status=suspended").AssertPropMissing("organizations.data.0")
	admin.Get("/platform-admin/activity").AssertProp("events.data.0.action", "organization.plan").AssertProp("events.data.0.detail", "Starter")

	member.Get(base+"/leads").AssertStatus(403).AssertInertia("Blocked").AssertProp("reason", "module").AssertProp("module", "leads").AssertProp("plan", "Starter")
	member.Post(base+"/leads", url.Values{"name": {"Maya"}}).AssertStatus(403)
	member.Get(base + "/transactions").AssertStatus(403)
	member.Get(fmt.Sprintf("/organizations/%d/hr", organization.ID)).AssertStatus(403).AssertProp("module", "hr")
	member.Get(base + "/calendar").AssertOK()
	member.Get("/dashboard").AssertOK().AssertPropMissing(fmt.Sprintf("teamModules.%d.2", team.ID))

	member.Post(base+"/projects", url.Values{"name": {"Website"}}).AssertRedirect(base + "/projects")
	member.Post(base+"/projects", url.Values{"name": {"App"}}).AssertInvalid("name")
	member.Post(fmt.Sprintf("/organizations/%d/branches", organization.ID), url.Values{"name": {"Second"}}).AssertInvalid("name")
	stranger := client.Create(factories.User)
	client.NewBrowser().ActingAs(&stranger).Post("/team-memberships", url.Values{"code": {team.Code}}).AssertInvalid("email")
	client.AssertDatabaseMissing("team_memberships", db.Values{"team_id": team.ID, "user_id": stranger.ID})

	admin.Delete(fmt.Sprintf("/platform-admin/plans/%d", starter.ID)).AssertInvalid("plan")
	admin.Delete(fmt.Sprintf("/platform-admin/plans/%d", planNamed(t, client, "Standard").ID)).AssertInvalid("plan")
	ended := time.Now().Add(-time.Hour)
	if err := model.Update(client.Context(), &organization, db.Values{"plan_expires_at": ended}); err != nil {
		t.Fatal(err)
	}
	member.Get(base + "/leads").AssertOK()
	admin.PutJSON(detail+"/plan", map[string]any{"plan_id": 0}).AssertRedirect(detail)
	client.AssertDatabaseHas("organizations", db.Values{"id": organization.ID, "plan_id": nil, "plan_expires_at": nil})
	admin.PutJSON(fmt.Sprintf("/platform-admin/plans/%d", starter.ID), map[string]any{
		"name": "Starter", "audience": "individual", "currency": "NPR", "modules": []string{"chat"}, "is_default": true, "is_active": true,
	}).AssertRedirect("/platform-admin/plans")
	client.AssertDatabaseHas("plans", db.Values{"id": starter.ID, "audience": "organization", "is_default": true, "max_projects": 0})
	client.AssertDatabaseCount("plans", 3)
	member.Get(base + "/leads").AssertStatus(403)
}

func TestSuspendedAccountsAreKeptOutUntilReactivated(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	team := branchOf(t, client, owner, "Sales")
	loner := client.Create(factories.User)
	if _, err := actions.CreateTeam(client.Context(), loner.ID, "Personal"); err != nil {
		t.Fatal(err)
	}
	root, admin := platformAdmin(client)
	organization := fmt.Sprintf("/platform-admin/organizations/%d", *team.OrganizationID)
	person := fmt.Sprintf("/platform-admin/users/%d", loner.ID)
	projects := fmt.Sprintf("/teams/%d/projects", team.ID)

	admin.Get("/platform-admin").AssertOK().AssertInertia("PlatformAdmin/Dashboard").AssertProp("totals.organizations", 1).
		AssertProp("totals.users", 3).AssertProp("totals.suspended_users", 0)
	admin.Get("/platform-admin/users?search="+url.QueryEscape(loner.Email)).AssertProp("users.total", 1).AssertProp("users.data.0.email", loner.Email)
	admin.Get(person).AssertOK().AssertInertia("PlatformAdmin/User").AssertProp("usage.branches", 1).AssertProp("self", false)

	admin.PutJSON(organization+"/suspension", map[string]any{"reason": "Unpaid invoice"}).AssertRedirect(organization)
	member := client.NewBrowser().ActingAs(&owner)
	member.Get(projects).AssertStatus(403).AssertInertia("Blocked").AssertProp("reason", "organization")
	member.Post(projects, url.Values{"name": {"Website"}}).AssertStatus(403)
	member.Get("/profile").AssertOK()
	admin.Get(organization).AssertProp("suspendedReason", "Unpaid invoice")
	admin.Get("/platform-admin/organizations?status=suspended").AssertProp("organizations.total", 1)
	admin.Delete(organization + "/suspension").AssertRedirect(organization)
	member.Get(projects).AssertOK()

	admin.PutJSON(person+"/suspension", map[string]any{}).AssertRedirect(person)
	suspended, err := model.Find[models.User](client.Context(), loner.ID)
	if err != nil {
		t.Fatal(err)
	}
	visitor := client.NewBrowser().ActingAs(&suspended)
	visitor.Get("/dashboard").AssertStatus(403).AssertInertia("Blocked").AssertProp("reason", "account")
	visitor.Get("/profile").AssertStatus(403)
	admin.Delete(person + "/suspension").AssertRedirect(person)
	client.NewBrowser().ActingAs(&loner).Get("/dashboard").AssertOK()
	admin.PutJSON(fmt.Sprintf("/platform-admin/users/%d/suspension", root.ID), map[string]any{}).AssertInvalid("reason")
}

func TestDeletingAnAccountTakesItsDataAndNoOneElses(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	guest := client.Create(factories.User)
	team := branchOf(t, client, owner, "Sales")
	organization, err := model.Find[models.Organization](client.Context(), *team.OrganizationID)
	if err != nil {
		t.Fatal(err)
	}
	shared, err := actions.CreateTeam(client.Context(), owner.ID, "Shared")
	if err != nil {
		t.Fatal(err)
	}
	own, err := actions.CreateTeam(client.Context(), guest.ID, "Mine")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), guest.ID, shared.Code); err != nil {
		t.Fatal(err)
	}
	theirs := models.Project{TeamID: shared.ID, CreatedBy: guest.ID, Name: "Made by the guest"}
	if err := model.Create(client.Context(), &theirs); err != nil {
		t.Fatal(err)
	}
	root, admin := platformAdmin(client)
	users := "/platform-admin/users"

	admin.DeleteJSON(fmt.Sprintf("%s/%d", users, owner.ID), map[string]any{"confirm": owner.Email}).AssertInvalid("confirm")
	admin.DeleteJSON(fmt.Sprintf("%s/%d", users, root.ID), map[string]any{"confirm": root.Email}).AssertInvalid("confirm")
	admin.DeleteJSON(fmt.Sprintf("%s/%d", users, guest.ID), map[string]any{"confirm": "someone@else.test"}).AssertInvalid("confirm")
	admin.DeleteJSON(fmt.Sprintf("%s/%d", users, guest.ID), map[string]any{"confirm": guest.Email}).AssertRedirect(users)
	client.AssertDatabaseMissing("users", db.Values{"id": guest.ID})
	client.AssertDatabaseMissing("teams", db.Values{"id": own.ID})
	client.AssertDatabaseHas("projects", db.Values{"id": theirs.ID, "created_by": owner.ID})

	detail := fmt.Sprintf("/platform-admin/organizations/%d", organization.ID)
	admin.DeleteJSON(detail, map[string]any{"confirm": "wrong"}).AssertInvalid("confirm")
	admin.DeleteJSON(detail, map[string]any{"confirm": organization.Name}).AssertRedirect("/platform-admin/organizations")
	client.AssertDatabaseMissing("organizations", db.Values{"id": organization.ID})
	client.AssertDatabaseMissing("teams", db.Values{"id": team.ID})
	client.AssertDatabaseHas("users", db.Values{"id": owner.ID})
	client.AssertDatabaseHas("teams", db.Values{"id": shared.ID})
	admin.Get("/platform-admin/activity").AssertProp("events.data.0.action", "organization.deleted").AssertProp("events.data.1.action", "user.deleted")
}
