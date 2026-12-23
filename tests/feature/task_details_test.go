package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
	"fmt"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/webtest"
	"net/url"
	"testing"
)

func TestTaskDetailsAndPrivatePictures(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("local"))
	user := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: user.ID, Name: "Project"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	browser := client.ActingAs(&user).From(path)
	fields := url.Values{"title": {"Detailed task"}, "assignee_id": {fmt.Sprint(user.ID)}, "priority": {"high"}, "due_date": {"2026-12-20"}}
	browser.Upload(path+"/tasks", fields,
		webtest.FakeImage("pictures[]", "one.png", 20, 20),
		webtest.FakeImage("pictures[]", "two.png", 20, 20),
		webtest.FakeImage("pictures[]", "three.png", 20, 20),
	).AssertRedirect(path)
	task, err := model.Query[models.Task]().WhereEq("project_id", project.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "assignee_id": user.ID, "priority": "high", "due_date": "2026-12-20"})
	client.AssertDatabaseCount("task_images", 3)
	browser.Get(path).AssertOK().AssertProp("tasks.0.assignee.name", user.Name).AssertProp("tasks.0.priority", "high").AssertProp("tasks.0.due_date", "2026-12-20").AssertPropMissing("tasks.0.images.0.path")
	image, err := model.Query[models.TaskImage]().WhereEq("task_id", task.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	imagePath := fmt.Sprintf("%s/tasks/%d/images/%d", path, task.ID, image.ID)
	browser.Get(imagePath).AssertOK()
	client.ActingAs(&outsider).Get(imagePath).AssertStatus(404)
	browser.Post(path+"/tasks", url.Values{"title": {"Invalid"}, "assignee_id": {fmt.Sprint(outsider.ID)}}).AssertInvalid("assignee_id")
	browser.Post(path+"/tasks", url.Values{"title": {"Invalid"}, "priority": {"wrong"}, "due_date": {"2026-02-30"}}).AssertInvalid("priority", "due_date")
	browser.Upload(path+"/tasks", fields, webtest.FakeFile("pictures[]", "bad.png", 1)).AssertInvalid("pictures.0")
	files := make([]webtest.File, 6)
	for i := range files {
		files[i] = webtest.FakeImage("pictures[]", fmt.Sprintf("%d.png", i), 10, 10)
	}
	browser.Upload(path+"/tasks", fields, files...).AssertInvalid("pictures")
	client.AssertDatabaseCount("tasks", 1)
	client.AssertDatabaseCount("task_images", 3)

	taskPath := fmt.Sprintf("%s/tasks/%d", path, task.ID)
	browser.Put(taskPath, url.Values{
		"title": {" "}, "assignee_id": {fmt.Sprint(outsider.ID)}, "priority": {"wrong"},
	}).AssertInvalid("title", "assignee_id", "priority")
	browser.Put(taskPath, url.Values{
		"title": {"Updated task"}, "description": {"Review the changes"}, "priority": {"urgent"},
		"due_date": {"2026-12-22"}, "status": {"in_review"},
	}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{
		"id": task.ID, "title": "Updated task", "description": "Review the changes", "priority": "urgent",
		"due_date": "2026-12-22", "status": "in_review", "assignee_id": user.ID,
	})
	browser.Put(taskPath, url.Values{
		"description": {""}, "assignee_id": {""}, "due_date": {""},
	}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{
		"id": task.ID, "title": "Updated task", "description": nil, "assignee_id": nil, "due_date": nil,
	})
	browser.Get(imagePath).AssertOK()
	browser.Delete(taskPath).AssertRedirect(path)
	client.AssertDatabaseCount("tasks", 0)
	client.AssertDatabaseCount("task_images", 0)
	client.AssertDatabaseCount("task_notifications", 0)
	browser.Get(imagePath).AssertStatus(404)
	exists, err := storage.Use("local").Exists(client.Context(), image.Path)
	if err != nil || exists {
		t.Fatalf("deleted task image still in storage: exists=%v, err=%v", exists, err)
	}
}
