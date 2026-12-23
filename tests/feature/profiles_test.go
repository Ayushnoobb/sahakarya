package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/tests"
	"testing"
)

func TestProfileShowsOnlyTheSignedInUser(t *testing.T) {
	client := tests.New(t)
	client.Get("/profile").AssertRedirect("/")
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
