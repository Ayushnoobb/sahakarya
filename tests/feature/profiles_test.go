package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/tests"
	"go.laravel.com/db"
	"net/url"
	"testing"
)

func TestProfileShowsOnlyTheSignedInUser(t *testing.T) {
	client := tests.New(t)
	client.Get("/profile").AssertRedirect("/login")
	user := client.Create(factories.User)
	client.ActingAs(&user).Get("/profile").AssertOK().AssertInertia("Profile/Show").AssertProp("auth.name", user.Name).AssertProp("auth.email", user.Email).AssertPropMissing("auth.password").AssertPropMissing("auth.remember_token").AssertPropMissing("teamId")
}

func TestProfileUsesAMembershipForTheWorkspace(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	other := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "My team")
	if err != nil {
		t.Fatal(err)
	}
	foreign, err := actions.CreateTeam(client.Context(), other.ID, "Other team")
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&user).WithSession(map[string]any{"current_team_id": foreign.ID}).Get("/profile").AssertOK().AssertProp("teamId", team.ID)
	client.ActingAs(&user).WithSession(map[string]any{"current_team_id": team.ID}).Get("/profile").AssertOK().AssertProp("teamId", team.ID)
}

func TestMembersCanRenameThemselves(t *testing.T) {
	client := tests.New(t)
	client.Put("/profile", url.Values{"name": {"Nobody"}}).AssertRedirect("/login")
	user := client.Create(factories.User)
	browser := client.ActingAs(&user).From("/profile")

	browser.Put("/profile", url.Values{"name": {""}}).AssertInvalid("name")
	browser.Put("/profile", url.Values{"name": {"Asha Karki"}, "email": {"taken@example.com"}}).AssertRedirect("/profile")
	client.AssertDatabaseHas("users", db.Values{"id": user.ID, "name": "Asha Karki", "email": user.Email})
}
