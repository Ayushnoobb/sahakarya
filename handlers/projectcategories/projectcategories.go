package projectcategories

import (
	"app/actions"
	"app/handlers/projects"
	"app/models"
	"context"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewCategory struct {
	Color string `json:"color"`
	Name  string `json:"name"`
}

func (f *NewCategory) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(80)), rule.Field(&f.Color, rule.In("#64748B", "#6366F1", "#A855F7", "#22C55E", "#F59E0B", "#EF4444")))
}
func Store(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewCategory]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Color == "" {
		input.Color = "#6366F1"
	}
	category := models.Category{ProjectID: project.ID, Name: input.Name, Color: input.Color}
	if err := model.Create(r, &category); err != nil {
		if db.IsUniqueViolation(err) {
			return web.Invalid("name", "This category already exists in this project.")
		}
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Category created.")
	return web.RedirectRoute("projects.show", "team", team.ID, "project", project.ID)
}

func Update(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return web.Fail(err)
	}
	if category.ProjectID != project.ID {
		return web.Abort(404)
	}
	input, err := r.Validate[NewCategory]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Color == "" {
		input.Color = category.Color
	}
	if err := model.Update(r, &category, db.Values{"name": input.Name, "color": input.Color}); err != nil {
		if db.IsUniqueViolation(err) {
			return web.Invalid("name", "This category already exists in this project.")
		}
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Category updated.")
	return web.RedirectRoute("projects.show", "team", team.ID, "project", project.ID)
}

func Destroy(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return web.Fail(err)
	}
	if category.ProjectID != project.ID {
		return web.Abort(404)
	}
	if err := db.Transaction(r, func(ctx context.Context) error {
		tasks, err := model.Query[models.Task]().WhereEq("category_id", category.ID).LockForUpdate().Get(ctx)
		if err != nil {
			return err
		}
		for _, task := range tasks {
			if err := actions.NotifyTaskMoved(ctx, task, task.CategoryID, nil, *models.CurrentUser(r)); err != nil {
				return err
			}
		}
		return model.Delete(ctx, &category)
	}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Category deleted. Its tasks are now uncategorized.")
	return web.RedirectRoute("projects.show", "team", team.ID, "project", project.ID)
}
