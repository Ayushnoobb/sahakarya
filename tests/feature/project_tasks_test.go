package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
	"fmt"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"net/url"
	"strings"
	"testing"
)

func TestProjectTasksCanBeCreatedAndMoved(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Website"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	browser := client.ActingAs(&member)
	browser.Get(path).AssertOK().AssertInertia("Projects/Show").AssertProp("project.name", "Website").AssertProp("navigationProjects.0.name", "Website").AssertPropMissing("navigationProjects.1")
	browser.Post(path+"/tasks", url.Values{"title": {"Build navigation"}, "status": {"todo"}, "created_by": {fmt.Sprint(owner.ID)}, "project_id": {"99999"}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"title": "Build navigation", "project_id": project.ID, "created_by": member.ID, "status": "todo"})
	task, err := model.Query[models.Task]().WhereEq("project_id", project.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	for _, status := range []string{"in_progress", "in_review", "completed", "pending", "blocked", "todo"} {
		browser.Put(fmt.Sprintf("%s/tasks/%d", path, task.ID), url.Values{"status": {status}}).AssertRedirect(path)
		browser.Get(path).AssertProp("tasks.0.status", status)
	}
	browser.Post(path+"/tasks", url.Values{"title": {" "}, "status": {"invented"}}).AssertInvalid("title", "status")
	browser.Post(path+"/tasks", url.Values{"title": {strings.Repeat("x", 201)}, "description": {strings.Repeat("x", 4001)}, "status": {"todo"}}).AssertInvalid("title", "description")
	browser.Put(fmt.Sprintf("%s/tasks/%d", path, task.ID), url.Values{"status": {"invented"}}).AssertInvalid("status")
	client.AssertDatabaseCount("tasks", 1)
}

func TestProjectTasksAreScopedToProjectAndTeam(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Private")
	if err != nil {
		t.Fatal(err)
	}
	otherTeam, err := actions.CreateTeam(client.Context(), outsider.ID, "Other")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Private"}
	otherProject := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Separate"}
	for _, item := range []*models.Project{&project, &otherProject} {
		if err := model.Create(client.Context(), item); err != nil {
			t.Fatal(err)
		}
	}
	task := models.Task{ProjectID: otherProject.ID, CreatedBy: owner.ID, Title: "Separate task", Status: "todo"}
	if err := model.Create(client.Context(), &task); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	taskPath := fmt.Sprintf("%s/tasks/%d", path, task.ID)
	client.Get(path).AssertRedirect("/login")
	client.Post(path+"/tasks", url.Values{}).AssertRedirect("/login")
	client.Put(taskPath, url.Values{}).AssertRedirect("/login")
	client.Delete(taskPath).AssertRedirect("/login")
	client.ActingAs(&outsider).Get("/profile").AssertOK().AssertPropMissing("navigationProjects.0")
	client.ActingAs(&outsider).Get(path).AssertStatus(404)
	client.ActingAs(&outsider).Post(path+"/tasks", url.Values{"title": {"Blocked"}, "status": {"todo"}}).AssertStatus(404)
	client.ActingAs(&outsider).Put(taskPath, url.Values{"status": {"completed"}}).AssertStatus(404)
	client.ActingAs(&outsider).Delete(taskPath).AssertStatus(404)
	client.ActingAs(&outsider).Get(fmt.Sprintf("/teams/%d/projects/%d", otherTeam.ID, project.ID)).AssertStatus(404)
	client.ActingAs(&owner).Put(taskPath, url.Values{"status": {"completed"}}).AssertStatus(404)
	client.ActingAs(&owner).Delete(taskPath).AssertStatus(404)
	client.ActingAs(&owner).Get(path).AssertPropMissing("tasks.0")
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "status": "todo"})
	client.AssertDatabaseCount("tasks", 1)
}

func TestTaskScopeAndReportersAcceptSeveralNewValues(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: owner.ID, Name: "Website"}
	if err := model.Create(client.Context(), &project); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	browser := client.ActingAs(&owner)

	browser.Post(path+"/tasks", url.Values{"title": {"Fix login"}, "status": {"todo"}, "tags": {"auth, mobile ,auth"}, "reported_by": {"Front desk, A client"}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"title": "Fix login", "tags": "auth, mobile", "reported_by": "Front desk, A client"})
	browser.Post(path+"/tasks", url.Values{"title": {"Tidy footer"}, "status": {"todo"}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"title": "Tidy footer", "tags": "", "reported_by": owner.Name})

	task, err := model.Query[models.Task]().WhereEq("title", "Fix login").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	browser.Put(fmt.Sprintf("%s/tasks/%d", path, task.ID), url.Values{"status": {"in_progress"}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "tags": "auth, mobile", "reported_by": "Front desk, A client"})
	browser.Put(fmt.Sprintf("%s/tasks/%d", path, task.ID), url.Values{"tags": {"billing"}, "reported_by": {""}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "tags": "billing", "reported_by": ""})

	browser.Get(path).AssertOK().
		AssertProp("tags.0", "billing").AssertPropMissing("tags.1").
		AssertProp("reporters.0", owner.Name).AssertPropMissing("reporters.1")
}
