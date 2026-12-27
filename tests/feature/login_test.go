package feature_test

import (
	"net/url"
	"strings"
	"testing"

	"app/database/factories"
	"app/tests"
)

func TestLoginPersistsSessionAndRedirectsToDashboard(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	client.Post("/login", url.Values{"email": {strings.ToUpper(user.Email)}, "password": {"password"}}).
		AssertRedirect("/dashboard").AssertAuthenticatedAs(&user)
	client.Get("/dashboard").AssertRedirect("/teams/new")
	client.Post("/teams", url.Values{"name": {"My team"}}).AssertRedirect("/dashboard")
	client.Get("/dashboard").AssertOK().AssertInertia("Dashboard")
	client.Get("/login").AssertRedirect("/dashboard")
	client.NewBrowser().Get("/dashboard").AssertRedirect("/login")
}

func TestLoginRestoresTheWorkspaceModeSavedOnTheAccount(t *testing.T) {
	client := tests.New(t)
	individual := client.Create(factories.User)
	owner := client.Create(factories.User)

	browser := client.NewBrowser()
	browser.Post("/login", url.Values{"email": {individual.Email}, "password": {"password"}}).AssertRedirect("/dashboard")
	browser.Get("/teams/new").AssertInertia("Teams/Create").AssertProp("organizationMode", false)

	client.NewBrowser().ActingAs(&owner).Post("/organizations", url.Values{"name": {"Acme"}}).AssertRedirect("/organizations")
	browser = client.NewBrowser()
	browser.Post("/login", url.Values{"email": {owner.Email}, "password": {"password"}}).AssertRedirect("/organizations")
	browser.Get("/teams/new").AssertInertia("Teams/Create").AssertProp("organizationMode", true)
}

func TestLoginRejectsInvalidCredentials(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	for _, email := range []string{user.Email, "missing@example.com"} {
		client.From("/login").Post("/login", url.Values{"email": {email}, "password": {"wrong-password"}}).
			AssertRedirect("/login").AssertInvalid("email").AssertGuest()
		client.Get("/dashboard").AssertRedirect("/login")
	}
}

func TestLoginRequiresEmailAndPassword(t *testing.T) {
	client := tests.New(t)
	client.From("/login").Post("/login", url.Values{}).AssertInvalid("email", "password").AssertGuest()
	client.From("/login").Post("/login", url.Values{"email": {"invalid"}, "password": {"password"}}).
		AssertInvalid("email").AssertGuest()
}

func TestLoginIsRateLimited(t *testing.T) {
	client := tests.New(t)
	for range 5 {
		client.PostJSON("/login", map[string]string{}).AssertStatus(422)
	}
	client.PostJSON("/login", map[string]string{}).AssertStatus(429).AssertGuest()
}

func TestLoginRejectsOversizedEmail(t *testing.T) {
	client := tests.New(t)
	client.From("/login").Post("/login", url.Values{
		"email":    {strings.Repeat("a", 256) + "@example.com"},
		"password": {"password"},
	}).AssertInvalid("email").AssertGuest()
}
