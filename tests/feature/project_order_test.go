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
	"testing"
)

func TestProjectOrderPersistsAndIsScoped(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: user.ID, Name: "Work"}
	other := models.Project{TeamID: team.ID, CreatedBy: user.ID, Name: "Other"}
	for _, p := range []*models.Project{&project, &other} {
		if err := model.Create(client.Context(), p); err != nil {
			t.Fatal(err)
		}
	}
	first := models.Category{ProjectID: project.ID, Name: "First"}
	second := models.Category{ProjectID: project.ID, Name: "Second"}
	foreign := models.Category{ProjectID: other.ID, Name: "Foreign"}
	for _, c := range []*models.Category{&first, &second, &foreign} {
		if err := model.Create(client.Context(), c); err != nil {
			t.Fatal(err)
		}
	}
	a := models.Task{ProjectID: project.ID, CreatedBy: user.ID, Title: "A", Status: "todo", CategoryID: &first.ID}
	b := models.Task{ProjectID: project.ID, CreatedBy: user.ID, Title: "B", Status: "todo", CategoryID: &first.ID}
	foreignTask := models.Task{ProjectID: other.ID, CreatedBy: user.ID, Title: "Foreign", Status: "todo"}
	for _, task := range []*models.Task{&a, &b, &foreignTask} {
		if err := model.Create(client.Context(), task); err != nil {
			t.Fatal(err)
		}
	}
	path := fmt.Sprintf("/teams/%d/projects/%d", team.ID, project.ID)
	endpoint := path + "/order"
	client.Put(endpoint, url.Values{}).AssertRedirect("/login")
	client.ActingAs(&outsider).Put(endpoint, url.Values{}).AssertStatus(404)
	browser := client.ActingAs(&user).From(path)
	browser.Put(endpoint, url.Values{"kind": {"category"}, "id": {fmt.Sprint(second.ID)}, "before_id": {fmt.Sprint(first.ID)}}).AssertRedirect(path)
	browser.Get(path).AssertProp("categories.0.id", second.ID).AssertProp("categories.1.id", first.ID)
	browser.Put(endpoint, url.Values{"kind": {"task"}, "id": {fmt.Sprint(b.ID)}, "before_id": {fmt.Sprint(a.ID)}, "category_id": {fmt.Sprint(second.ID)}}).AssertRedirect(path)
	browser.Get(path).AssertProp("tasks.0.id", b.ID).AssertProp("tasks.0.category_id", second.ID).AssertProp("tasks.1.id", a.ID)
	browser.Put(endpoint, url.Values{"kind": {"task"}, "id": {fmt.Sprint(b.ID)}, "category_id": {fmt.Sprint(first.ID)}}).AssertRedirect(path)
	browser.Get(path).AssertProp("tasks.1.id", b.ID).AssertProp("tasks.1.category_id", first.ID)
	browser.Put(endpoint, url.Values{"kind": {"category"}, "id": {fmt.Sprint(first.ID)}, "before_id": {fmt.Sprint(foreign.ID)}}).AssertStatus(404)
	browser.Put(endpoint, url.Values{"kind": {"task"}, "id": {fmt.Sprint(a.ID)}, "category_id": {fmt.Sprint(foreign.ID)}}).AssertStatus(404)
	browser.Put(endpoint, url.Values{"kind": {"task"}, "id": {fmt.Sprint(foreignTask.ID)}}).AssertStatus(404)
	browser.Put(endpoint, url.Values{"kind": {"task"}, "id": {fmt.Sprint(a.ID)}, "before_id": {fmt.Sprint(foreignTask.ID)}}).AssertStatus(404)
	browser.Put(endpoint, url.Values{"kind": {"bad"}, "id": {"0"}}).AssertInvalid("kind", "id")
	client.AssertDatabaseHas("tasks", db.Values{"id": a.ID, "category_id": first.ID})
	browser.Get(path).AssertProp("tasks.0.id", a.ID).AssertProp("categories.0.id", second.ID)
}
