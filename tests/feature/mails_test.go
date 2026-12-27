package feature_test

import (
	"strings"
	"testing"

	"app/actions"
	"app/database/factories"
	"app/mails"
	"app/models"
	"app/tests"
	"go.laravel.com/mail"
	"go.laravel.com/model"
)

func TestEmailsNameTheOrganizationWorkspaceAndProject(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	organization := models.Organization{Name: "Acme Group", OwnerID: owner.ID}
	if err := model.Create(client.Context(), &organization); err != nil {
		t.Fatal(err)
	}
	team, err := actions.CreateOrganizationTeam(client.Context(), organization, "Platform")
	if err != nil {
		t.Fatal(err)
	}
	scope, err := actions.TeamScope(client.Context(), team)
	if err != nil {
		t.Fatal(err)
	}
	scope.Project, scope.Task = "Billing", "Ship invoices"
	email, err := mail.Render(client.Context(), mails.TaskNotification{Kind: "assigned", Title: "A task was assigned to you", Body: "Body", URL: "https://example.com/task", Scope: scope})
	if err != nil {
		t.Fatal(err)
	}
	if email.Subject != "[Acme Group › Platform › Billing] A task was assigned to you" {
		t.Fatalf("unexpected subject %q", email.Subject)
	}
	for _, part := range []string{"Acme Group", "Platform", "Billing", "Ship invoices", "https://example.com/task"} {
		if !strings.Contains(email.HTML, part) || !strings.Contains(email.Text, part) {
			t.Fatalf("email does not mention %q", part)
		}
	}
}
