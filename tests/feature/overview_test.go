package feature_test

import (
	"fmt"
	"testing"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestOverviewSummarizesTheSignedInMembersWork(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Launch"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	today := date.Today(client.Context())
	yesterday, nextWeek, nextMonth := today.AddDays(-1), today.AddDays(5), today.AddDays(30)
	for _, task := range []models.Task{
		{Title: "Overdue", Status: "in_progress", AssigneeID: &member.ID, DueDate: &yesterday},
		{Title: "Due soon", Status: "todo", AssigneeID: &member.ID, DueDate: &nextWeek},
		{Title: "Later", Status: "todo", AssigneeID: &member.ID, DueDate: &nextMonth},
		{Title: "Shipped", Status: "completed", AssigneeID: &member.ID, DueDate: &yesterday},
		{Title: "Someone else's", Status: "todo", AssigneeID: &owner.ID},
	} {
		task.ProjectID, task.CreatedBy, task.Priority = project.ID, owner.ID, "medium"
		if err := model.Create(client.Context(), &task); err != nil {
			t.Fatal(err)
		}
	}
	path := fmt.Sprintf("/teams/%d/overview", team.ID)

	client.Get(path).AssertRedirect("/login")
	client.ActingAs(&outsider).Get(path).AssertStatus(404)
	client.ActingAs(&member).Get(path).AssertOK().AssertInertia("Overview").
		AssertProp("workload.open", 3).
		AssertProp("workload.overdue", 1).
		AssertProp("workload.due_soon", 1).
		AssertProp("workload.completed", 1).
		AssertProp("assigned.0.title", "Overdue").
		AssertProp("assigned.0.project", "Launch").
		AssertProp("assigned.2.title", "Later").
		AssertPropMissing("assigned.3").
		AssertProp("progress.0.total", 5).
		AssertProp("progress.0.completed", 1).
		AssertProp("memberCount", 2)
}

func TestProjectListIncludesTaskProgress(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: user.ID, Name: "Launch"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	for _, status := range []string{"todo", "completed", "completed"} {
		task := models.Task{ProjectID: project.ID, CreatedBy: user.ID, Title: status, Status: status, Priority: "medium"}
		if err := model.Create(client.Context(), &task); err != nil {
			t.Fatal(err)
		}
	}

	client.ActingAs(&user).Get(fmt.Sprintf("/teams/%d/projects", team.ID)).AssertOK().
		AssertProp("progress.0.project_id", project.ID).
		AssertProp("progress.0.total", 3).
		AssertProp("progress.0.completed", 2)
}

func TestOverviewShowsMyDayToOrganizationEmployees(t *testing.T) {
	client := tests.New(t)
	owner, hrPath := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, hrPath)
	guest := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	team.OrganizationID = &member.OrganizationID
	if err := model.Save(client.Context(), &team); err != nil {
		t.Fatal(err)
	}
	for _, user := range []models.User{employee, guest} {
		if _, err := actions.JoinTeam(client.Context(), user.ID, team.Code); err != nil {
			t.Fatal(err)
		}
	}
	// Joining a branch enrols people as employees; someone whose HR access was revoked has no day card.
	if _, err := model.Query[models.OrganizationMember]().WhereEq("user_id", guest.ID).Update(client.Context(), db.Values{"active": false}); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/overview", team.ID)
	staff := client.NewBrowser().ActingAs(&employee)

	staff.Get(path).AssertOK().
		AssertProp("myDay.organization_name", "Acme HR").
		AssertProp("myDay.employee", true).
		AssertProp("myDay.clocked_in_at", nil).
		AssertProp("myDay.team", nil)
	staff.Post(hrPath+"/attendance", nil).AssertRedirect(hrPath)
	staff.Get(path).AssertProp("myDay.on_break", false)
	client.AssertDatabaseCount("hr_attendance_entries", 1)

	client.NewBrowser().ActingAs(&owner).Get(path).AssertOK().
		AssertProp("myDay.team.clocked_in", 1).
		AssertProp("myDay.team.leave_requests", 0)
	client.NewBrowser().ActingAs(&guest).Get(path).AssertOK().AssertProp("myDay", nil)
}
