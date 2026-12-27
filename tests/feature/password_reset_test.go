package feature_test

import (
	"net/url"
	"strings"
	"testing"

	"app/database/factories"
	"app/mails"
	"app/tests"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
)

func TestUsersCanResetAForgottenPassword(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := client.Create(factories.User)

	client.Get("/forgot-password").AssertOK().AssertInertia("Passwords/Forgot")
	client.Post("/forgot-password", url.Values{"email": {strings.ToUpper(user.Email)}}).AssertRedirect("/forgot-password")

	var link *url.URL
	emails.AssertQueued(func(m mails.PasswordReset, email mail.QueuedEmail) bool {
		link, _ = url.Parse(m.URL)
		return email.HasTo(user.Email) && m.Name == user.Name && m.Minutes == 60
	})
	token := strings.TrimPrefix(link.Path, "/reset-password/")
	client.Get(link.RequestURI()).AssertInertia("Passwords/Reset").AssertProp("expired", false).AssertProp("email", user.Email)

	form := url.Values{"token": {token}, "email": {user.Email}, "password": {"brand-new-password"}, "password_confirmation": {"different"}}
	client.From(link.RequestURI()).Post("/reset-password", form).AssertInvalid("password").AssertGuest()
	form.Set("password_confirmation", "brand-new-password")
	client.Post("/reset-password", form).AssertRedirect("/dashboard").AssertAuthenticated()

	fresh := tests.New(t)
	fresh.Get(link.RequestURI()).AssertProp("expired", true)
}

func TestResetLinksAreNotSentToUnknownAddressesAndTokensAreChecked(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := client.Create(factories.User)

	client.Post("/forgot-password", url.Values{"email": {"nobody@example.com"}}).AssertRedirect("/forgot-password")
	emails.AssertQueuedTimes[mails.PasswordReset](0)
	client.From("/forgot-password").Post("/forgot-password", url.Values{"email": {"not-an-email"}}).AssertInvalid("email")

	client.From("/login").Post("/reset-password", url.Values{"token": {"forged"}, "email": {user.Email}, "password": {"brand-new-password"}, "password_confirmation": {"brand-new-password"}}).AssertInvalid("email").AssertGuest()
	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/dashboard")
}
