package actions

import (
	"app/mails"
	"app/models"
	"context"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
)

func NotifyTaskAssigned(ctx context.Context, task models.Task, actor models.User) error {
	if task.AssigneeID == nil {
		return nil
	}
	return notifyTask(ctx, task, *task.AssigneeID, "assigned", "A task was assigned to you",
		fmt.Sprintf("%s assigned “%s” to you.", actor.Name, task.Title), nil, true)
}

func NotifyTaskMoved(ctx context.Context, task models.Task, previous, next *int64, actor models.User) error {
	if task.AssigneeID == nil || sameCategory(previous, next) {
		return nil
	}
	from, err := categoryName(ctx, previous)
	if err != nil {
		return err
	}
	to, err := categoryName(ctx, next)
	if err != nil {
		return err
	}
	return notifyTask(ctx, task, *task.AssigneeID, "moved", "Your task changed category",
		fmt.Sprintf("%s moved “%s” from %s to %s.", actor.Name, task.Title, from, to), nil, actor.ID != *task.AssigneeID)
}

func NotifyTaskCompleted(ctx context.Context, task models.Task, actor models.User) error {
	if task.CreatedBy == actor.ID {
		return nil
	}
	return notifyTask(ctx, task, task.CreatedBy, "completed", "A task you created was completed",
		fmt.Sprintf("%s completed “%s”.", actor.Name, task.Title), nil, true)
}

func sameCategory(a, b *int64) bool { return a == nil && b == nil || a != nil && b != nil && *a == *b }

func categoryName(ctx context.Context, id *int64) (string, error) {
	if id == nil {
		return "Uncategorized", nil
	}
	category, err := model.Find[models.Category](ctx, *id)
	return category.Name, err
}

func notifyTask(ctx context.Context, task models.Task, recipientID int64, kind, title, body string, dedupe *string, email bool) error {
	project, err := model.Find[models.Project](ctx, task.ProjectID)
	if err != nil {
		return err
	}
	member, err := model.Query[models.TeamMembership]().WhereEq("team_id", project.TeamID).WhereEq("user_id", recipientID).Exists(ctx)
	if err != nil || !member {
		return err
	}
	path := fmt.Sprintf("/teams/%d/projects/%d?task=%d", project.TeamID, project.ID, task.ID)
	item := models.TaskNotification{UserID: recipientID, TaskID: &task.ID, TeamID: project.TeamID, Kind: kind, Title: title, Body: body, URL: path, DedupeKey: dedupe}
	if err := model.Create(ctx, &item); err != nil {
		return err
	}
	if email {
		user, err := model.Find[models.User](ctx, recipientID)
		if err != nil {
			return err
		}
		link, err := urls.Route(ctx, "projects.show", "team", project.TeamID, "project", project.ID, "task", task.ID)
		if err != nil {
			return err
		}
		team, err := model.Find[models.Team](ctx, project.TeamID)
		if err != nil {
			return err
		}
		scope, err := TeamScope(ctx, team)
		if err != nil {
			return err
		}
		scope.Project, scope.Task = project.Name, task.Title
		if err := mail.To(mail.Addr(user.Email, user.Name)).Queue(ctx, mails.TaskNotification{Kind: kind, Title: title, Body: body, URL: link, Scope: scope}); err != nil {
			return err
		}
	}
	return broadcast.Send(ctx, broadcast.Private(fmt.Sprintf("chat-users.%d", recipientID)), "notifications.updated", map[string]any{"id": item.ID})
}
