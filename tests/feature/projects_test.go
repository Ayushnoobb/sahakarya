package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"app/actions"
	"app/database/factories"
	"app/tests"
	"go.laravel.com/db"
)

func TestTeamMembersCanCreateProjects(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects", team.ID)
	browser := client.ActingAs(&member)
	browser.Get(path).AssertOK().AssertInertia("Projects/Index").AssertProp("total", 0)
	browser.Post(path, url.Values{"name": {"Website redesign"}, "description": {"Improve onboarding"}, "team_id": {"99999"}, "created_by": {fmt.Sprint(owner.ID)}}).AssertRedirect(path)
	client.AssertDatabaseHas("projects", db.Values{"name": "Website redesign", "description": "Improve onboarding", "team_id": team.ID, "created_by": member.ID})
	browser.Get(path).AssertProp("total", 1).AssertProp("projects.0.name", "Website redesign")
	browser.Post(path, url.Values{"name": {"No description"}}).AssertRedirect(path)
	client.AssertDatabaseHas("projects", db.Values{"name": "No description", "description": nil})
}

func TestProjectsAreRestrictedToTeamMembers(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Private")
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects", team.ID)
	client.Get(path).AssertRedirect("/login")
	client.Post(path, url.Values{"name": {"Blocked"}}).AssertRedirect("/login")
	client.ActingAs(&outsider).Get(path).AssertStatus(404)
	client.ActingAs(&outsider).Post(path, url.Values{"name": {"Blocked"}}).AssertStatus(404)
	client.ActingAs(&owner).Post(path, url.Values{"name": {"Private project"}}).AssertRedirect(path)
	other, err := actions.CreateTeam(client.Context(), outsider.ID, "Other team")
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&outsider).Get(fmt.Sprintf("/teams/%d/projects", other.ID)).AssertProp("total", 0)
	client.AssertDatabaseCount("projects", 1)
}

func TestProjectValidation(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects", team.ID)
	browser := client.ActingAs(&user).From(path)
	browser.Post(path, url.Values{}).AssertInvalid("name")
	browser.Post(path, url.Values{"name": {"  "}}).AssertInvalid("name")
	browser.Post(path, url.Values{"name": {strings.Repeat("a", 101)}}).AssertInvalid("name")
	browser.Post(path, url.Values{"name": {"Project"}, "description": {strings.Repeat("a", 2001)}}).AssertInvalid("description")
	client.AssertDatabaseCount("projects", 0)
}

func TestProjectPagination(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects", team.ID)
	browser := client.ActingAs(&user)
	for i := range 16 {
		browser.Post(path, url.Values{"name": {fmt.Sprintf("Project %02d", i)}}).AssertRedirect(path)
	}
	browser.Get(path).AssertProp("total", 16).AssertProp("currentPage", 1).AssertProp("projects.0.name", "Project 15").AssertProp("projects.14.name", "Project 01").AssertPropMissing("projects.15")
	browser.Get(path+"?page=2").AssertProp("currentPage", 2).AssertProp("projects.0.name", "Project 00").AssertPropMissing("projects.1")
}
