package taskfiles

import (
	"context"
	"errors"
	"log/slog"

	"app/actions"
	"app/handlers/taskcomments"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

// Types lists what people may attach to tasks and chat messages.
var Types = []string{"pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "zip", "png", "jpg", "jpeg", "webp", "gif"}

type NewFile struct {
	File *web.Upload `json:"file"`
}

func (f *NewFile) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.File, rule.Required, rule.Mimes(Types...), rule.Max(10240)))
}

func Store(r *web.Request) *web.Response {
	task, err := taskcomments.MemberTask(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewFile]()
	if err != nil {
		return web.Fail(err)
	}
	path, err := input.File.Store(r, storage.Use("local"), "task-files")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	file := models.TaskFile{TaskID: task.ID, UserID: &user.ID, Name: input.File.Name, Path: path, Size: input.File.Size}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &file); err != nil {
			return err
		}
		return actions.RecordTaskActivity(ctx, task.ID, user.ID, "file", "attached "+file.Name)
	})
	if err != nil {
		return web.Fail(errors.Join(err, storage.Use("local").Delete(r, path)))
	}
	return web.JSON(map[string]any{"file": file})
}

func Show(r *web.Request) *web.Response {
	file, err := memberFile(r)
	if err != nil {
		return web.Fail(err)
	}
	response := web.DiskDownload(storage.From(r).Disk("local"), file.Path, file.Name)
	response.Header.Set("Cache-Control", "private, no-store")
	return response
}

func Destroy(r *web.Request) *web.Response {
	file, err := memberFile(r)
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Delete(ctx, &file); err != nil {
			return err
		}
		return actions.RecordTaskActivity(ctx, file.TaskID, user.ID, "file", "removed "+file.Name)
	})
	if err != nil {
		return web.Fail(err)
	}
	if err := storage.Use("local").Delete(context.WithoutCancel(r), file.Path); err != nil {
		slog.WarnContext(r, "Could not remove deleted task file", "file_id", file.ID, "error", err)
	}
	return web.JSON(map[string]any{"deleted": file.ID})
}

func memberFile(r *web.Request) (models.TaskFile, error) {
	task, err := taskcomments.MemberTask(r)
	if err != nil {
		return models.TaskFile{}, err
	}
	file, err := model.FromRoute[models.TaskFile](r, "file")
	if err != nil {
		return models.TaskFile{}, err
	}
	if file.TaskID != task.ID {
		return models.TaskFile{}, &db.NotFoundError{Table: "task_files"}
	}
	return file, nil
}
