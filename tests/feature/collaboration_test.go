package feature_test

import (
	"fmt"
	"net/url"
	"testing"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/actions"
	"app/database/factories"
	"app/mails"
	"app/models"
	"app/tests"
)

type workspace struct {
	owner, member models.User
	team          models.Team
	project       models.Project
	task          models.Task
	base          string
}

func newWorkspace(t *testing.T, client *laraveltest.Client) workspace {
	t.Helper()
	w := workspace{owner: client.Create(factories.User), member: client.Create(factories.User)}
	team, err := actions.CreateTeam(client.Context(), w.owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	w.team = team
	if _, err := actions.JoinTeam(client.Context(), w.member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	w.project = models.Project{TeamID: team.ID, CreatedBy: w.owner.ID, Name: "Launch"}
	if err := model.Create(client.Context(), &w.project); err != nil {
		t.Fatal(err)
	}
	tomorrow := date.Today(client.Context()).AddDays(1)
	w.task = models.Task{
		ProjectID: w.project.ID, CreatedBy: w.owner.ID, Title: "Write the launch post", Status: "todo",
		Priority: "medium", AssigneeID: &w.member.ID, DueDate: &tomorrow,
	}
	if err := model.Create(client.Context(), &w.task); err != nil {
		t.Fatal(err)
	}
	w.base = fmt.Sprintf("/teams/%d/projects/%d", team.ID, w.project.ID)
	return w
}

func TestTaskCommentsNotifyMentionsAndFollowers(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	w := newWorkspace(t, client)
	bystander := client.Create(factories.User)
	if _, err := actions.JoinTeam(client.Context(), bystander.ID, w.team.Code); err != nil {
		t.Fatal(err)
	}
	outsider := client.Create(factories.User)
	comments := fmt.Sprintf("%s/tasks/%d/comments", w.base, w.task.ID)
	activity := fmt.Sprintf("%s/tasks/%d/activity", w.base, w.task.ID)

	client.NewBrowser().ActingAs(&outsider).PostJSON(comments, map[string]any{"body": "Hi"}).AssertStatus(404)
	owner := client.NewBrowser().ActingAs(&w.owner)
	owner.PostJSON(comments, map[string]any{"body": " "}).AssertStatus(422)
	owner.PostJSON(comments, map[string]any{"body": "Can you check this, @" + bystander.Name + "?"}).
		AssertOK().AssertJSONPath("comment.user.name", w.owner.Name)

	// The mentioned person is emailed; the assignee is told in the app only; the author is not told.
	emails.AssertQueuedTimes[mails.TaskNotification](1)
	client.AssertDatabaseHas("task_notifications", map[string]any{"user_id": bystander.ID, "kind": "mentioned"})
	client.AssertDatabaseHas("task_notifications", map[string]any{"user_id": w.member.ID, "kind": "commented"})
	client.AssertDatabaseMissing("task_notifications", map[string]any{"user_id": w.owner.ID})

	client.NewBrowser().ActingAs(&w.member).GetJSON(activity).AssertOK().
		AssertJSONCount("comments", 1).AssertJSONPath("comments.0.user.name", w.owner.Name)
	comment, err := model.Query[models.TaskComment]().First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.NewBrowser().ActingAs(&w.member).DeleteJSON(fmt.Sprintf("%s/%d", comments, comment.ID), nil).AssertStatus(403)
	owner.DeleteJSON(fmt.Sprintf("%s/%d", comments, comment.ID), nil).AssertOK()
	client.AssertDatabaseCount("task_comments", 0)
}

func TestTaskActivityRecordsChanges(t *testing.T) {
	client := tests.New(t)
	w := newWorkspace(t, client)
	owner := client.NewBrowser().ActingAs(&w.owner).From(w.base)

	owner.Post(w.base+"/tasks", url.Values{"title": {"Plan the party"}}).AssertRedirect(w.base)
	client.AssertDatabaseHas("task_activities", map[string]any{"kind": "created", "user_id": w.owner.ID})

	owner.Put(fmt.Sprintf("%s/tasks/%d", w.base, w.task.ID), url.Values{
		"status": {"in_review"}, "priority": {"urgent"}, "assignee_id": {fmt.Sprint(w.owner.ID)},
	}).AssertRedirect(w.base)
	client.AssertDatabaseHas("task_activities", map[string]any{"task_id": w.task.ID, "kind": "status", "detail": "changed status to in review"})
	client.AssertDatabaseHas("task_activities", map[string]any{"task_id": w.task.ID, "kind": "priority", "detail": "set priority to urgent"})
	client.AssertDatabaseHas("task_activities", map[string]any{"task_id": w.task.ID, "kind": "assignee", "detail": "assigned this to " + w.owner.Name})
	owner.GetJSON(fmt.Sprintf("%s/tasks/%d/activity", w.base, w.task.ID)).AssertJSONCount("activities", 3).
		AssertJSONPath("activities.0.user.name", w.owner.Name)
}

func TestTaskAndChatFilesArePrivateToTheTeam(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("local"))
	w := newWorkspace(t, client)
	outsider := client.Create(factories.User)
	files := fmt.Sprintf("%s/tasks/%d/files", w.base, w.task.ID)
	member := client.NewBrowser().ActingAs(&w.member)

	member.From(w.base).Upload(files, nil, webtest.FakeFile("file", "notes.bin", 4)).AssertInvalid("file")
	member.Upload(files, nil, webtest.FakeImage("file", "mockup.png", 20, 20)).AssertOK().AssertJSONPath("file.name", "mockup.png")
	file, err := model.Query[models.TaskFile]().First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseHas("task_activities", map[string]any{"task_id": w.task.ID, "kind": "file", "detail": "attached mockup.png"})
	download := fmt.Sprintf("%s/%d", files, file.ID)
	member.Get(download).AssertOK()
	client.NewBrowser().ActingAs(&outsider).Get(download).AssertStatus(404)
	member.DeleteJSON(download, nil).AssertOK()
	client.AssertDatabaseCount("task_files", 0)

	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", w.team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	messages := fmt.Sprintf("/teams/%d/chats/%d/messages", w.team.ID, room.ID)
	member.Upload(messages, url.Values{"client_id": {"30000000-0000-4000-8000-000000000001"}},
		webtest.FakeImage("file", "sketch.png", 20, 20)).AssertOK().
		AssertJSONPath("message.file_name", "sketch.png").AssertJSONMissingPath("message.file_path")
	message, err := model.Query[models.ChatMessage]().First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	attachment := fmt.Sprintf("%s/%d/file", messages, message.ID)
	member.Get(attachment).AssertOK()
	client.NewBrowser().ActingAs(&outsider).Get(attachment).AssertStatus(404)
}

func TestTeamRolesLimitGuestsAndLetAdminsInvite(t *testing.T) {
	client := tests.New(t)
	mailtest.New(client)
	w := newWorkspace(t, client)
	membership, err := model.Query[models.TeamMembership]().WhereEq("team_id", w.team.ID).WhereEq("user_id", w.member.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	role := fmt.Sprintf("/teams/%d/members/%d/role", w.team.ID, membership.ID)
	invitations := fmt.Sprintf("/teams/%d/invitations", w.team.ID)
	owner := client.NewBrowser().ActingAs(&w.owner).From("/dashboard")
	member := client.NewBrowser().ActingAs(&w.member).From("/dashboard")

	member.Put(role, url.Values{"role": {"admin"}}).AssertStatus(403)
	member.Post(invitations, url.Values{"email": {"new@example.com"}}).AssertStatus(403)
	owner.Put(role, url.Values{"role": {"owner"}}).AssertInvalid("role")

	owner.Put(role, url.Values{"role": {"admin"}}).AssertRedirect("/dashboard")
	member.Post(invitations, url.Values{"email": {"new@example.com"}}).AssertRedirect("/dashboard")
	member.Get("/dashboard").AssertProp("canInvite", true).AssertProp("canManageRoles", false)

	owner.Put(role, url.Values{"role": {"guest"}}).AssertRedirect("/dashboard")
	member.Get(w.base).AssertOK()
	member.Post(w.base+"/tasks", url.Values{"title": {"Not allowed"}}).AssertStatus(403)
	member.Put(fmt.Sprintf("%s/tasks/%d", w.base, w.task.ID), url.Values{"status": {"completed"}}).AssertStatus(403)
	member.PostJSON(fmt.Sprintf("%s/tasks/%d/comments", w.base, w.task.ID), map[string]any{"body": "Hi"}).AssertStatus(403)
	client.AssertDatabaseCount("tasks", 1)
}

func TestMyTasksCalendarAndSearch(t *testing.T) {
	client := tests.New(t)
	client.TravelTo(time.Date(2027, 3, 10, 9, 0, 0, 0, time.UTC))
	w := newWorkspace(t, client)
	other, err := actions.CreateTeam(client.Context(), w.member.ID, "Side project")
	if err != nil {
		t.Fatal(err)
	}
	side := models.Project{TeamID: other.ID, CreatedBy: w.member.ID, Name: "Garden"}
	if err := model.Create(client.Context(), &side); err != nil {
		t.Fatal(err)
	}
	if err := model.Create(client.Context(), &models.Task{
		ProjectID: side.ID, CreatedBy: w.member.ID, Title: "Buy seeds", Status: "todo", Priority: "low", AssigneeID: &w.member.ID,
	}); err != nil {
		t.Fatal(err)
	}
	member := client.NewBrowser().ActingAs(&w.member)

	member.Get("/my-tasks").AssertOK().AssertInertia("MyTasks").
		AssertProp("tasks.0.title", "Write the launch post").AssertProp("tasks.0.team", "Product").
		AssertProp("tasks.1.title", "Buy seeds").AssertProp("tasks.1.team", "Side project").
		AssertPropMissing("tasks.2")
	client.NewBrowser().ActingAs(&w.owner).Get("/my-tasks").AssertPropMissing("tasks.0")

	calendar := fmt.Sprintf("/teams/%d/calendar", w.team.ID)
	member.Get(calendar).AssertOK().AssertInertia("Calendar").AssertProp("month", "2027-03").
		AssertProp("tasks.0.title", "Write the launch post").AssertProp("tasks.0.mine", true)
	member.Get(calendar+"?month=2027-08").AssertProp("month", "2027-08").AssertPropMissing("tasks.0")
	member.Get(calendar+"?month=soon").AssertProp("month", "2027-03")
	client.NewBrowser().ActingAs(&w.owner).Get(fmt.Sprintf("/teams/%d/calendar", other.ID)).AssertStatus(404)

	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", w.team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	member.PostJSON(fmt.Sprintf("/teams/%d/chats/%d/messages", w.team.ID, room.ID),
		map[string]any{"body": "The LAUNCH date moved", "client_id": "40000000-0000-4000-8000-000000000001"}).AssertOK()
	search := fmt.Sprintf("/teams/%d/search", w.team.ID)
	member.GetJSON(search+"?q=launch").AssertOK().
		AssertJSONCount("tasks", 1).AssertJSONPath("tasks.0.title", "Write the launch post").
		AssertJSONCount("messages", 1).AssertJSONPath("messages.0.author", w.member.Name)
	member.GetJSON(search+"?q=seeds").AssertJSONCount("tasks", 0)
	member.GetJSON(search+"?q=%25").AssertJSONCount("tasks", 0)
	client.NewBrowser().ActingAs(&w.owner).GetJSON(fmt.Sprintf("/teams/%d/search?q=seeds", other.ID)).AssertStatus(404)
}

func TestPunchingFromTheOverviewReturnsThere(t *testing.T) {
	client := tests.New(t)
	owner, hrPath := createHRWorkspace(t, client)
	employee, _ := inviteHREmployee(t, client, owner, hrPath)
	staff := client.NewBrowser().ActingAs(&employee)

	staff.Post(hrPath+"/attendance?return_to=/teams/7/overview", nil).AssertRedirect("/teams/7/overview")
	staff.Patch(hrPath+"/attendance?return_to=https://example.org/", nil).AssertRedirect(hrPath)
}
