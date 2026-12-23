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
	client.Get("/").AssertRedirect("/dashboard")
	client.NewBrowser().Get("/dashboard").AssertRedirect("/")
}

func TestLoginRejectsInvalidCredentials(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	for _, email := range []string{user.Email, "missing@example.com"} {
		client.From("/").Post("/login", url.Values{"email": {email}, "password": {"wrong-password"}}).
			AssertRedirect("/").AssertInvalid("email").AssertGuest()
		client.Get("/dashboard").AssertRedirect("/")
	}
}

func TestLoginRequiresEmailAndPassword(t *testing.T) {
	client := tests.New(t)
	client.From("/").Post("/login", url.Values{}).AssertInvalid("email", "password").AssertGuest()
	client.From("/").Post("/login", url.Values{"email": {"invalid"}, "password": {"password"}}).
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
	client.From("/").Post("/login", url.Values{
		"email":    {strings.Repeat("a", 256) + "@example.com"},
		"password": {"password"},
	}).AssertInvalid("email").AssertGuest()
}
