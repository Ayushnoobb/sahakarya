package feature_test

import (
	"app/actions"
	"app/commands"
	"app/database/factories"
	"app/mails"
	"app/models"
	"app/tests"
	"fmt"
	"go.laravel.com/broadcasttest"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
	"net/url"
	"strings"
	"testing"
	"time"
)

func TestTaskAssignmentAndCategoryNotifications(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	broadcasts := broadcasttest.New(client)
	actor := client.Create(factories.User)
	assignee := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), actor.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), assignee.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: actor.ID, Name: "Project"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	category := models.Category{ProjectID: project.ID, Name: "Review"}
	if err := model.Create(client.Context(), &category); err != nil {
		t.Fatal(err)
	}
	base := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	browser := client.ActingAs(&actor).From(base)
	browser.Post(base+"/tasks", url.Values{"title": {"Ship website"}, "assignee_id": {fmt.Sprint(assignee.ID)}}).AssertRedirect(base)
	task, err := model.Query[models.Task]().WhereEq("project_id", project.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	emails.AssertQueued(func(m mails.TaskNotification, email mail.QueuedEmail) bool {
		return email.HasTo(assignee.Email) && m.Scope == (mails.Scope{Workspace: team.Name, Project: "Project", Task: "Ship website"}) && strings.Contains(m.Body, actor.Name) && strings.Contains(m.URL, fmt.Sprintf("task=%d", task.ID))
	})
	client.AssertDatabaseHas("task_notifications", db.Values{"user_id": assignee.ID, "task_id": task.ID, "kind": "assigned"})
	if len(broadcasts.Named("notifications.updated")) != 1 {
		t.Fatal("missing live notification")
	}
	client.ActingAs(&assignee).GetJSON("/notifications").AssertJSONCount("items", 1).AssertJSONPath("unread_count", 1)
	browser.GetJSON("/notifications").AssertJSONCount("items", 0)
	item, err := model.Query[models.TaskNotification]().WhereEq("task_id", task.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&outsider).PutJSON(fmt.Sprintf("/notifications/%d", item.ID), map[string]any{}).AssertStatus(404)
	client.ActingAs(&assignee).PutJSON(fmt.Sprintf("/notifications/%d", item.ID), map[string]any{}).AssertOK()
	client.ActingAs(&assignee).GetJSON("/notifications").AssertJSONPath("unread_count", 0).AssertJSONCount("items", 1)
	browser.Put(base+"/order", url.Values{"kind": {"task"}, "id": {fmt.Sprint(task.ID)}, "category_id": {fmt.Sprint(category.ID)}}).AssertRedirect(base)
	browser.Put(base+"/order", url.Values{"kind": {"task"}, "id": {fmt.Sprint(task.ID)}, "category_id": {fmt.Sprint(category.ID)}}).AssertRedirect(base)
	client.AssertDatabaseCount("task_notifications", 2)
	moved, err := model.Query[models.TaskNotification]().WhereEq("kind", "moved").First(client.Context())
	if err != nil || !strings.Contains(moved.Body, actor.Name) || !strings.Contains(moved.Body, "Uncategorized to Review") {
		t.Fatalf("invalid move notification: %+v %v", moved, err)
	}
	browser.Put(fmt.Sprintf("%s/tasks/%d/category", base, task.ID), url.Values{}).AssertRedirect(base)
	client.AssertDatabaseCount("task_notifications", 3)
	emails.AssertQueuedTimes[mails.TaskNotification](3)
	// Bulk read uses a snapshot cutoff and cannot touch another user's notifications.
	client.ActingAs(&outsider).PostJSON("/notification-reads", map[string]any{"through_id": moved.ID + 100}).AssertOK()
	client.ActingAs(&assignee).GetJSON("/notifications").AssertJSONPath("unread_count", 2)
	client.ActingAs(&assignee).PostJSON("/notification-reads", map[string]any{"through_id": moved.ID}).AssertOK()
	client.ActingAs(&assignee).GetJSON("/notifications").AssertJSONPath("unread_count", 1)
	client.ActingAs(&assignee).GetJSON(fmt.Sprintf("/notifications?before=%d", moved.ID)).AssertJSONCount("items", 1)
	client.ActingAs(&assignee).PostJSON("/notification-reads", map[string]any{"through_id": 0}).AssertStatus(422)
}

func TestTaskDueRemindersAreOncePerDueDateAndSkipIneligibleTasks(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	broadcasttest.New(client)
	// This is already December 5 in the configured Kathmandu timezone.
	client.TravelTo(time.Date(2026, 12, 4, 20, 0, 0, 0, time.UTC))
	owner := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Project"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	today := date.Of(time.Date(2026, 12, 5, 0, 0, 0, 0, time.UTC))
	tomorrow, later, yesterday := today.AddDays(1), today.AddDays(3), today.AddDays(-1)
	dueDates := []*date.Date{&today, &tomorrow, &later, &yesterday, nil, &tomorrow, &tomorrow}
	var tasks []models.Task
	for i, due := range dueDates {
		task := models.Task{ProjectID: project.ID, CreatedBy: owner.ID, AssigneeID: &owner.ID, Title: fmt.Sprintf("Task %d", i), Status: "todo", DueDate: due}
		if i == 5 {
			task.Status = "completed"
		}
		if i == 6 {
			task.AssigneeID = nil
		}
		if err := model.Create(client.Context(), &task); err != nil {
			t.Fatal(err)
		}
		tasks = append(tasks, task)
	}
	for i := 0; i < 2; i++ {
		if err := commands.SendTaskReminders(client.Context()); err != nil {
			t.Fatal(err)
		}
	}
	client.AssertDatabaseCount("task_notifications", 2)
	emails.AssertQueuedTimes[mails.TaskNotification](2)
	// A changed deadline is eligible for its own reminder.
	if err := model.Update(client.Context(), &tasks[0], db.Values{"due_date": tomorrow}); err != nil {
		t.Fatal(err)
	}
	if err := commands.SendTaskReminders(client.Context()); err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseCount("task_notifications", 3)
	emails.AssertQueuedTimes[mails.TaskNotification](3)
}
