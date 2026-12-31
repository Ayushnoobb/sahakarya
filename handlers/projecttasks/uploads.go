package projecttasks

import (
	"app/actions"
	"app/models"
	"context"
	"errors"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"
)

func createTask(r *web.Request, projectID int64, input NewTask) error {
	paths := make([]string, 0, len(input.Pictures))
	err := db.Transaction(r, func(ctx context.Context) error {
		reportedBy := normalizeTags(input.ReportedBy)
		if reportedBy == "" {
			reportedBy = normalizeTags(models.CurrentUser(r).Name)
		}
		task := models.Task{ProjectID: projectID, CreatedBy: models.CurrentUser(r).ID, ReportedBy: reportedBy, Title: input.Title, Description: input.Description, Tags: normalizeTags(input.Tags), AssigneeIDs: joinAssigneeIDs(input.AssigneeIDs), Status: input.Status, CategoryID: input.CategoryID, AssigneeID: input.AssigneeID, Priority: input.Priority, DueDate: input.DueDate}
		if err := model.Create(ctx, &task); err != nil {
			return err
		}
		for _, picture := range input.Pictures {
			path, err := picture.Store(ctx, storage.Use("local"), "task-images")
			if err != nil {
				return err
			}
			paths = append(paths, path)
			image := models.TaskImage{TaskID: task.ID, Path: path}
			if err := model.Create(ctx, &image); err != nil {
				return err
			}
		}
		if err := actions.RecordTaskActivity(ctx, task.ID, task.CreatedBy, "created", "created this task"); err != nil {
			return err
		}
		return actions.NotifyTaskAssigned(ctx, task, *models.CurrentUser(r))
	})
	if err != nil {
		for _, path := range paths {
			err = errors.Join(err, storage.Use("local").Delete(r, path))
		}
	}
	return err
}
