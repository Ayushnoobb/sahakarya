package taskimages

import (
	"app/handlers/projects"
	"app/models"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	_, project, err := projects.MemberProject(r)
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
	image, err := model.FromRoute[models.TaskImage](r, "image")
	if err != nil {
		return web.Fail(err)
	}
	if image.TaskID != task.ID {
		return web.Abort(404)
	}
	return web.DiskFile(storage.From(r).Disk("local"), image.Path)
}
