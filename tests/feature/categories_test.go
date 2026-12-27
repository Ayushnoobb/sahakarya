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

func TestProjectCategoriesAndTaskMoves(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: user.ID, Name: "Project"}
	other := models.Project{TeamID: team.ID, CreatedBy: user.ID, Name: "Other"}
	for _, p := range []*models.Project{&project, &other} {
		if err := model.Create(client.Context(), p); err != nil {
			t.Fatal(err)
		}
	}
	path := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	otherPath := fmt.Sprintf("/teams/%d/projects/%d", team.ID, other.ID)
	client.Post(path+"/categories", url.Values{"name": {"Design"}}).AssertRedirect("/login")
	client.ActingAs(&outsider).Post(path+"/categories", url.Values{"name": {"Design"}}).AssertStatus(404)
	browser := client.ActingAs(&user).From(path)
	browser.Post(path+"/categories", url.Values{"name": {"Design"}, "color": {"#22C55E"}}).AssertRedirect(path)
	browser.Post(path+"/categories", url.Values{"name": {"Design"}}).AssertInvalid("name")
	browser.Post(path+"/categories", url.Values{"name": {" "}}).AssertInvalid("name")
	browser.Post(path+"/categories", url.Values{"name": {strings.Repeat("x", 81)}}).AssertInvalid("name")
	browser.Post(otherPath+"/categories", url.Values{"name": {"Design"}}).AssertRedirect(otherPath)
	category, err := model.Query[models.Category]().WhereEq("project_id", project.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	browser.Post(path+"/categories", url.Values{"name": {"Invalid color"}, "color": {"red"}}).AssertInvalid("color")
	browser.Get(path).AssertProp("categories.0.color", "#22C55E").AssertProp("categories.0.name", "Design").AssertPropMissing("categories.1")
	browser.Post(path+"/tasks", url.Values{"title": {"Sketch"}, "category_id": {fmt.Sprint(category.ID)}}).AssertRedirect(path)
	browser.Post(otherPath+"/tasks", url.Values{"title": {"Invalid"}, "status": {"todo"}, "category_id": {fmt.Sprint(category.ID)}}).AssertInvalid("category_id")
	task, err := model.Query[models.Task]().WhereEq("project_id", project.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	move := fmt.Sprintf("%s/tasks/%d/category", path, task.ID)
	browser.Put(move, url.Values{"category_id": {""}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "category_id": nil})
	browser.Put(move, url.Values{"category_id": {fmt.Sprint(category.ID)}}).AssertRedirect(path)
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "category_id": category.ID})
	browser.Put(move, url.Values{"category_id": {"999999"}}).AssertInvalid("category_id")
	browser.Put(fmt.Sprintf("%s/tasks/%d/category", otherPath, task.ID), url.Values{"category_id": {""}}).AssertStatus(404)
	client.ActingAs(&outsider).Put(move, url.Values{"category_id": {""}}).AssertStatus(404)
	client.AssertDatabaseCount("categories", 2)
	client.AssertDatabaseCount("tasks", 1)
	categoryPath := fmt.Sprintf("%s/categories/%d", path, category.ID)
	otherCategoryPath := fmt.Sprintf("%s/categories/%d", otherPath, category.ID)
	client.ActingAs(&outsider).Put(categoryPath, url.Values{"name": {"Blocked"}}).AssertStatus(404)
	client.ActingAs(&outsider).Delete(categoryPath).AssertStatus(404)
	browser.Put(otherCategoryPath, url.Values{"name": {"Blocked"}}).AssertStatus(404)
	browser.Delete(otherCategoryPath).AssertStatus(404)
	browser.Put(categoryPath, url.Values{"name": {""}, "color": {"invalid"}}).AssertInvalid("name", "color")
	browser.Put(categoryPath, url.Values{"name": {"Ready"}, "color": {"#EF4444"}}).AssertRedirect(path)
	client.AssertDatabaseHas("categories", db.Values{"id": category.ID, "name": "Ready", "color": "#EF4444"})
	browser.Delete(categoryPath).AssertRedirect(path)
	client.AssertDatabaseMissing("categories", db.Values{"id": category.ID})
	client.AssertDatabaseHas("tasks", db.Values{"id": task.ID, "category_id": nil})
	client.AssertDatabaseCount("tasks", 1)

}
