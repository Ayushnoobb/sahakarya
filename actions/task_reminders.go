package actions

import (
	"app/models"
	"context"
	"fmt"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
)

// The task lock serializes concurrent scheduler runs and keeps reminder deduplication atomic.
func SendTaskReminders(ctx context.Context, today date.Date) error {
	query := db.Table("tasks").Select("id").WhereNotNull("assignee_id").Where("status", "!=", "completed").Where("due_date", ">=", today).Where("due_date", "<=", today.AddDays(1))
	for batch, err := range query.ChunkByID[struct{ ID int64 }](ctx, 100, "id") {
		if err != nil {
			return err
		}
		for _, candidate := range batch {
			if err := db.Transaction(ctx, func(tx context.Context) error {
				task, err := model.Query[models.Task]().WhereEq("id", candidate.ID).LockForUpdate().First(tx)
				if db.IsNotFound(err) {
					return nil
				}
				if err != nil {
					return err
				}
				if task.AssigneeID == nil || task.DueDate == nil || task.Status == "completed" || task.DueDate.Before(today) || task.DueDate.After(today.AddDays(1)) {
					return nil
				}
				key := fmt.Sprintf("due:%d:%d:%s", task.ID, *task.AssigneeID, task.DueDate.String())
				exists, err := model.Query[models.TaskNotification]().WhereEq("dedupe_key", key).Exists(tx)
				if err != nil || exists {
					return err
				}
				return notifyTask(tx, task, *task.AssigneeID, "due", "Your task is due soon", fmt.Sprintf("“%s” is due on %s.", task.Title, task.DueDate.Format("January 2, 2006")), &key, true)
			}); err != nil {
				return err
			}
		}
	}
	return nil
}
