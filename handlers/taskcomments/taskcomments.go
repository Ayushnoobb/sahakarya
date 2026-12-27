package taskcomments

import (
	"context"
	"strings"

	"app/actions"
	"app/handlers/projects"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewComment struct {
	Body string `json:"body"`
}

func (f *NewComment) Rules() validation.Rules {
	f.Body = strings.TrimSpace(f.Body)
	return validation.For(f, rule.Field(&f.Body, rule.Required, rule.Max(4000)))
}

// Index returns everything that happened on a task: comments, changes and files.
func Index(r *web.Request) *web.Response {
	task, err := MemberTask(r)
	if err != nil {
		return web.Fail(err)
	}
	comments, err := model.Query[models.TaskComment]().WhereEq("task_id", task.ID).With("user").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	activities, err := model.Query[models.TaskActivity]().WhereEq("task_id", task.ID).With("user").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	files, err := model.Query[models.TaskFile]().WhereEq("task_id", task.ID).OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"comments": comments, "activities": activities, "files": files})
}

func Store(r *web.Request) *web.Response {
	task, err := MemberTask(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewComment]()
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	comment := models.TaskComment{TaskID: task.ID, UserID: user.ID, Body: input.Body}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &comment); err != nil {
			return err
		}
		return actions.NotifyTaskComment(ctx, task, comment, *user)
	})
	if err != nil {
		return web.Fail(err)
	}
	comment.User = user
	return web.JSON(map[string]any{"comment": comment})
}

func Destroy(r *web.Request) *web.Response {
	task, err := MemberTask(r)
	if err != nil {
		return web.Fail(err)
	}
	comment, err := model.FromRoute[models.TaskComment](r, "comment")
	if err != nil {
		return web.Fail(err)
	}
	if comment.TaskID != task.ID {
		return web.Abort(404)
	}
	if comment.UserID != models.CurrentUser(r).ID {
		return web.Abort(403)
	}
	if err := model.Delete(r, &comment); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"deleted": comment.ID})
}

func MemberTask(r *web.Request) (models.Task, error) {
	_, project, err := projects.MemberProject(r)
	if err != nil {
		return models.Task{}, err
	}
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return models.Task{}, err
	}
	if task.ProjectID != project.ID {
		return models.Task{}, &db.NotFoundError{Table: "tasks"}
	}
	return task, nil
}
