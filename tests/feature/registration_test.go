package feature_test

import (
	"app/models"
	"app/tests"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"strings"
	"testing"
)

func registrationInput() map[string]string {
	return map[string]string{"name": "Test User", "email": "TEST@example.com", "password": "test-password", "password_confirmation": "test-password"}
}

func TestRegistrationCreatesUserWithHashedPassword(t *testing.T) {
	client := tests.New(t)
	client.PostJSON("/api/auth/register", registrationInput()).AssertCreated().
		AssertJSONPath("email", "test@example.com").AssertJSONMissingPath("password").AssertJSONMissingPath("PasswordHash").AssertJSONMissingPath("remember_token")
	user, err := model.Query[models.User]().Where("email", "=", "test@example.com").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if !hash.Check("test-password", user.Password) {
		t.Fatal("stored password does not match its hash")
	}
	client.AssertDatabaseCount("users", 1)
}

func TestRegistrationRejectsDuplicateEmail(t *testing.T) {
	client := tests.New(t)
	client.PostJSON("/api/auth/register", registrationInput()).AssertCreated()
	input := registrationInput()
	input["email"] = "test@example.com"
	client.PostJSON("/api/auth/register", input).AssertStatus(422).AssertInvalid("email")
	client.AssertDatabaseCount("users", 1)
}

func TestRegistrationRejectsInvalidInput(t *testing.T) {
	for _, field := range []string{"name", "email", "password", "password_confirmation"} {
		t.Run(field, func(t *testing.T) {
			client := tests.New(t)
			input := registrationInput()
			input[field] = ""
			client.PostJSON("/api/auth/register", input).AssertStatus(422).AssertInvalid(field)
			client.AssertDatabaseCount("users", 0)
		})
	}
}

func TestRegistrationRejectsMismatchedAndOversizedPasswords(t *testing.T) {
	client := tests.New(t)
	input := registrationInput()
	input["password_confirmation"] = "different-password"
	client.PostJSON("/api/auth/register", input).AssertInvalid("password_confirmation")
	input["password"] = strings.Repeat("a", 73)
	input["password_confirmation"] = input["password"]
	client.PostJSON("/api/auth/register", input).AssertInvalid("password")
	client.AssertDatabaseCount("users", 0)
}

func TestRegistrationIsRateLimited(t *testing.T) {
	client := tests.New(t)
	for range 5 {
		client.PostJSON("/api/auth/register", map[string]string{}).AssertStatus(422)
	}
	client.PostJSON("/api/auth/register", map[string]string{}).AssertStatus(429)
}

func TestRegistrationValidatesFieldBoundaries(t *testing.T) {
	for _, test := range []struct{ field, value string }{
		{"name", "   "},
		{"name", strings.Repeat("a", 256)},
		{"email", "not-an-email"},
		{"email", strings.Repeat("a", 256) + "@example.com"},
		{"password", "short"},
		{"password", strings.Repeat("界", 25)},
	} {
		t.Run(test.field+"/"+test.value, func(t *testing.T) {
			client := tests.New(t)
			input := registrationInput()
			input[test.field] = test.value
			if test.field == "password" {
				input["password_confirmation"] = test.value
			}
			client.PostJSON("/api/auth/register", input).AssertStatus(422).AssertInvalid(test.field)
			client.AssertDatabaseCount("users", 0)
		})
	}
}
