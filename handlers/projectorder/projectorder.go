package projectorder

import (
	"app/actions"
	"app/handlers/projects"
	"app/models"
	"context"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Move struct {
	Kind       string `json:"kind"`
	ID         int64  `json:"id"`
	BeforeID   *int64 `json:"before_id"`
	CategoryID *int64 `json:"category_id"`
}

func (f *Move) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Kind, rule.Required, rule.In("task", "category")), rule.Field(&f.ID, rule.Required, rule.Min(1)), rule.Field(&f.BeforeID, rule.Min(1)), rule.Field(&f.CategoryID, rule.Min(1)))
}
func Update(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[Move]()
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := model.Query[models.Project]().WhereEq("id", project.ID).LockForUpdate().First(ctx); err != nil {
			return err
		}
		if input.Kind == "category" {
			items, err := model.Query[models.Category]().WhereEq("project_id", project.ID).OrderBy("position").OrderBy("id").Get(ctx)
			if err != nil {
				return err
			}
			ids := make([]int64, 0, len(items))
			for _, item := range items {
				ids = append(ids, item.ID)
			}
			order, err := moveBefore(ids, input.ID, input.BeforeID)
			if err != nil {
				return err
			}
			for i, id := range order {
				if _, err := model.Query[models.Category]().WhereEq("project_id", project.ID).WhereEq("id", id).Update(ctx, db.Values{"position": i}); err != nil {
					return err
				}
			}
			return nil
		}
		if input.CategoryID != nil {
			if _, err := model.Query[models.Category]().WhereEq("project_id", project.ID).WhereEq("id", *input.CategoryID).First(ctx); err != nil {
				return err
			}
		}
		items, err := model.Query[models.Task]().WhereEq("project_id", project.ID).LockForUpdate().OrderBy("position").OrderBy("id").Get(ctx)
		if err != nil {
			return err
		}
		ids := make([]int64, 0, len(items))
		for _, item := range items {
			ids = append(ids, item.ID)
		}
		order, err := moveBefore(ids, input.ID, input.BeforeID)
		if err != nil {
			return err
		}
		for i, id := range order {
			values := db.Values{"position": i}
			if id == input.ID {
				values["category_id"] = input.CategoryID
			}
			if _, err := model.Query[models.Task]().WhereEq("project_id", project.ID).WhereEq("id", id).Update(ctx, values); err != nil {
				return err
			}
		}
		for _, item := range items {
			if item.ID == input.ID {
				return actions.NotifyTaskMoved(ctx, item, item.CategoryID, input.CategoryID, *models.CurrentUser(r))
			}
		}
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("projects.show", "team", team.ID, "project", project.ID)
}
func moveBefore(ids []int64, id int64, before *int64) ([]int64, error) {
	found, anchor := false, before == nil
	for _, item := range ids {
		if item == id {
			found = true
		}
		if before != nil && item == *before {
			anchor = true
		}
	}
	if !found || !anchor {
		return nil, &db.NotFoundError{}
	}
	if before != nil && *before == id {
		return ids, nil
	}
	result := make([]int64, 0, len(ids))
	for _, item := range ids {
		if item == id {
			continue
		}
		if before != nil && item == *before {
			result = append(result, id)
		}
		result = append(result, item)
	}
	if before == nil {
		result = append(result, id)
	}
	return result, nil
}
