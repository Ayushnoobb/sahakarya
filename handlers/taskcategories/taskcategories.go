package taskcategories

import (
	"app/actions"
	"app/handlers/projects"
	"app/handlers/projecttasks"
	"app/models"
	"context"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func Update(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}
	if task.ProjectID != project.ID {
		return web.Abort(404)
	}
	input, err := r.Validate[projecttasks.TaskCategory]()
	if err != nil {
		return web.Fail(err)
	}
	if err := db.Transaction(r, func(ctx context.Context) error {
		locked, err := model.Query[models.Task]().WhereEq("id", task.ID).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		previous := locked.CategoryID
		if err := model.Update(ctx, &locked, db.Values{"category_id": input.CategoryID}); err != nil {
			return err
		}
		if err := actions.RecordTaskMove(ctx, locked, previous, input.CategoryID, *models.CurrentUser(r)); err != nil {
			return err
		}
		return actions.NotifyTaskMoved(ctx, locked, previous, input.CategoryID, *models.CurrentUser(r))
	}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Task category updated.")
	return web.RedirectRoute("projects.show", "team", team.ID, "project", project.ID)
}
