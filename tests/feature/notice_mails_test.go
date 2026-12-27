package feature_test

import (
	"fmt"
	"net/url"
	"testing"
	"time"

	"app/actions"
	"app/commands"
	"app/database/factories"
	"app/mails"
	"app/models"
	"app/tests"
	"go.laravel.com/broadcasttest"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
)

func assertNotice(t *testing.T, emails *mailtest.Fake, kind, to string) {
	t.Helper()
	emails.AssertQueued(func(m mails.Notice, email mail.QueuedEmail) bool { return m.Kind == kind && email.HasTo(to) })
}

func countNotices(emails *mailtest.Fake, kind string) int {
	count := 0
	for _, queued := range emails.Queued[mails.Notice]() {
		if queued.Mailable.Kind == kind {
			count++
		}
	}
	return count
}

func TestAccountOrganizationAndWorkspaceEmails(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	client.PostJSON("/register", verifiedRegistrationInput(t, client, emails, registrationInput())).AssertRedirect("/teams/new")
	assertNotice(t, emails, "welcome", "test@example.com")

	owner := client.Create(factories.User)
	browser := client.NewBrowser().ActingAs(&owner)
	browser.Post("/organizations", url.Values{"name": {"Acme Group"}}).AssertRedirect("/organizations")
	assertNotice(t, emails, "organization.created", owner.Email)

	team, err := actions.CreateTeam(client.Context(), owner.ID, "Platform")
	if err != nil {
		t.Fatal(err)
	}
	member := client.Create(factories.User)
	joiner := client.NewBrowser().ActingAs(&member)
	for range 2 {
		joiner.Get("/join/" + team.Code).AssertRedirect("/dashboard")
	}
	assertNotice(t, emails, "workspace.member-joined", owner.Email)
	if got := countNotices(emails, "workspace.member-joined"); got != 1 {
		t.Fatalf("expected one join email, got %d", got)
	}
}

func TestTaskCompletionEmailsTheCreatorOnce(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	broadcasttest.New(client)
	creator := client.Create(factories.User)
	teammate := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), creator.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), teammate.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: creator.ID, Name: "Launch"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	task := models.Task{ProjectID: project.ID, CreatedBy: creator.ID, Title: "Ship it", Status: "todo"}
	if err := model.Create(client.Context(), &task); err != nil {
		t.Fatal(err)
	}
	base := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	path := fmt.Sprintf("%s/tasks/%d", base, task.ID)
	for range 2 {
		client.NewBrowser().ActingAs(&teammate).Put(path, url.Values{"status": {"completed"}}).AssertRedirect(base)
	}
	client.NewBrowser().ActingAs(&creator).Put(path, url.Values{"status": {"todo"}}).AssertRedirect(base)
	client.NewBrowser().ActingAs(&creator).Put(path, url.Values{"status": {"completed"}}).AssertRedirect(base)
	emails.AssertQueuedTimes[mails.TaskNotification](1)
	emails.AssertQueued(func(m mails.TaskNotification, email mail.QueuedEmail) bool {
		return m.Kind == "completed" && email.HasTo(creator.Email) && m.Scope.Project == "Launch"
	})
}

func TestHREventsEmailThePeopleTheyAffect(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	client.TravelTo(time.Date(2026, 12, 26, 15, 0, 0, 0, time.UTC))
	owner, path := createHRWorkspace(t, client)
	employee, member := inviteHREmployee(t, client, owner, path)
	assertNotice(t, emails, "organization.invitation", employee.Email)
	admin := client.NewBrowser().ActingAs(&owner)
	staff := client.NewBrowser().ActingAs(&employee)

	admin.Post(path+"/shifts", url.Values{"name": {"Morning"}, "starts_at": {"05:00"}, "ends_at": {"13:00"}}).AssertRedirect(path)
	shift := findHRRecord[models.HRShift](t, client, "name", "Morning")
	admin.Post(path+"/roster", url.Values{"member_id": {fmt.Sprint(member.ID)}, "shift_id": {fmt.Sprint(shift.ID)}, "work_date": {"2026-12-27"}}).AssertRedirect(path)
	entry := findHRRecord[models.HRRosterEntry](t, client, "member_id", member.ID)
	admin.Patch(fmt.Sprintf("%s/roster/%d", path, entry.ID), nil).AssertRedirect(path)
	assertNotice(t, emails, "shift.published", employee.Email)

	if err := commands.SendShiftReminders(client.Context()); err != nil {
		t.Fatal(err)
	}
	assertNotice(t, emails, "shift.reminder", employee.Email)
	admin.Delete(fmt.Sprintf("%s/roster/%d", path, entry.ID)).AssertRedirect(path)
	assertNotice(t, emails, "shift.removed", employee.Email)

	admin.Post(path+"/leave-policies", url.Values{"name": {"Annual"}, "year": {"2027"}, "allowance": {"10"}}).AssertRedirect(path)
	policy := findHRRecord[models.HRLeavePolicy](t, client, "name", "Annual")
	staff.Post(path+"/leave-requests", url.Values{"policy_id": {fmt.Sprint(policy.ID)}, "starts_on": {"2027-01-11"}, "ends_on": {"2027-01-12"}}).AssertRedirect(path)
	assertNotice(t, emails, "leave.requested", owner.Email)
	if err := commands.SendPendingLeaveDigests(client.Context()); err != nil {
		t.Fatal(err)
	}
	assertNotice(t, emails, "leave.pending-digest", owner.Email)
	request := findHRRecord[models.HRLeaveRequest](t, client, "member_id", member.ID)
	admin.Patch(fmt.Sprintf("%s/leave-requests/%d", path, request.ID), url.Values{"status": {"approved"}}).AssertRedirect(path)
	assertNotice(t, emails, "leave.approved", employee.Email)

	staff.Post(path+"/attendance", nil).AssertRedirect(path)
	client.TravelTo(time.Date(2026, 12, 27, 3, 0, 0, 0, time.UTC))
	if err := commands.SendClockOutReminders(client.Context()); err != nil {
		t.Fatal(err)
	}
	assertNotice(t, emails, "attendance.open", employee.Email)

	admin.Delete(fmt.Sprintf("%s/members/%d", path, member.ID)).AssertRedirect(path)
	assertNotice(t, emails, "organization.access-removed", employee.Email)
}

func TestDigestsRespectTheEmailPreference(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	broadcasttest.New(client)
	client.TravelTo(time.Date(2026, 12, 28, 3, 0, 0, 0, time.UTC))
	owner := client.Create(factories.User)
	quiet := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), quiet.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	client.NewBrowser().ActingAs(&quiet).Put("/profile/email-preferences", url.Values{"digests": {"false"}}).AssertRedirect("/profile")
	client.AssertDatabaseHas("users", db.Values{"id": quiet.ID, "digest_emails": false})

	project := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Launch"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	yesterday := date.Of(time.Date(2026, 12, 27, 0, 0, 0, 0, time.UTC))
	for _, assignee := range []models.User{owner, quiet} {
		task := models.Task{ProjectID: project.ID, CreatedBy: owner.ID, AssigneeID: &assignee.ID, Title: "Overdue", Status: "todo", DueDate: &yesterday}
		if err := model.Create(client.Context(), &task); err != nil {
			t.Fatal(err)
		}
	}
	room := findHRRecord[models.ChatRoom](t, client, "team_id", team.ID)
	for _, author := range []models.User{owner, quiet} {
		if err := model.Create(client.Context(), &models.ChatMessage{ChatRoomID: room.ID, UserID: author.ID, Body: "Hello", ClientID: fmt.Sprint("c", author.ID)}); err != nil {
			t.Fatal(err)
		}
	}
	if err := commands.SendWeeklySummaries(client.Context()); err != nil {
		t.Fatal(err)
	}
	if err := commands.SendUnreadDigests(client.Context()); err != nil {
		t.Fatal(err)
	}
	emails.AssertQueued(func(m mails.Notice, email mail.QueuedEmail) bool {
		return m.Kind == "tasks.weekly-summary" && email.HasTo(owner.Email) && m.Details[0].Value == "1" && m.Details[2].Value == "1"
	})
	assertNotice(t, emails, "chat.unread-digest", owner.Email)
	if countNotices(emails, "tasks.weekly-summary") != 1 || countNotices(emails, "chat.unread-digest") != 1 {
		t.Fatal("digests were sent to someone who turned them off")
	}
}
