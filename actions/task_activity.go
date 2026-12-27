package actions

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"app/models"
	"go.laravel.com/model"
)

func RecordTaskActivity(ctx context.Context, taskID, userID int64, kind, detail string) error {
	return model.Create(ctx, &models.TaskActivity{TaskID: taskID, UserID: &userID, Kind: kind, Detail: detail})
}

// RecordTaskChanges logs one activity per field that differs between the two
// versions of a task.
func RecordTaskChanges(ctx context.Context, before, after models.Task, actor models.User) error {
	changes := map[string]string{}
	if before.Title != after.Title {
		changes["renamed"] = fmt.Sprintf("renamed this to “%s”", after.Title)
	}
	if before.Status != after.Status {
		changes["status"] = "changed status to " + strings.ReplaceAll(after.Status, "_", " ")
	}
	if before.Priority != after.Priority {
		changes["priority"] = "set priority to " + after.Priority
	}
	switch {
	case after.DueDate == nil && before.DueDate != nil:
		changes["due"] = "removed the due date"
	case after.DueDate != nil && (before.DueDate == nil || before.DueDate.String() != after.DueDate.String()):
		changes["due"] = "set the due date to " + after.DueDate.String()
	}
	switch {
	case after.AssigneeID == nil && before.AssigneeID != nil:
		changes["assignee"] = "removed the assignee"
	case after.AssigneeID != nil && (before.AssigneeID == nil || *before.AssigneeID != *after.AssigneeID):
		assignee, err := model.Find[models.User](ctx, *after.AssigneeID)
		if err != nil {
			return err
		}
		changes["assignee"] = "assigned this to " + assignee.Name
	}
	kinds := make([]string, 0, len(changes))
	for kind := range changes {
		kinds = append(kinds, kind)
	}
	sort.Strings(kinds)
	for _, kind := range kinds {
		if err := RecordTaskActivity(ctx, after.ID, actor.ID, kind, changes[kind]); err != nil {
			return err
		}
	}
	return nil
}

// NotifyTaskComment tells everyone mentioned with @Name, then the assignee and
// creator, about a new comment. Nobody is told twice, and the author never is.
func NotifyTaskComment(ctx context.Context, task models.Task, comment models.TaskComment, actor models.User) error {
	project, err := model.Find[models.Project](ctx, task.ProjectID)
	if err != nil {
		return err
	}
	memberships, err := model.Query[models.TeamMembership]().WhereEq("team_id", project.TeamID).With("user").OrderBy("id").Get(ctx)
	if err != nil {
		return err
	}
	told := map[int64]bool{actor.ID: true}
	body := strings.ToLower(comment.Body)
	excerpt := comment.Body
	if len([]rune(excerpt)) > 140 {
		excerpt = string([]rune(excerpt)[:140]) + "…"
	}
	for _, membership := range memberships {
		if told[membership.UserID] || !strings.Contains(body, "@"+strings.ToLower(membership.User.Name)) {
			continue
		}
		told[membership.UserID] = true
		if err := notifyTask(ctx, task, membership.UserID, "mentioned", "You were mentioned in a comment",
			fmt.Sprintf("%s mentioned you on “%s”: %s", actor.Name, task.Title, excerpt), nil, true); err != nil {
			return err
		}
	}
	followers := []int64{task.CreatedBy}
	if task.AssigneeID != nil {
		followers = append(followers, *task.AssigneeID)
	}
	for _, userID := range followers {
		if told[userID] {
			continue
		}
		told[userID] = true
		if err := notifyTask(ctx, task, userID, "commented", "New comment on a task",
			fmt.Sprintf("%s commented on “%s”: %s", actor.Name, task.Title, excerpt), nil, false); err != nil {
			return err
		}
	}
	return nil
}

func RecordTaskMove(ctx context.Context, task models.Task, previous, next *int64, actor models.User) error {
	if sameCategory(previous, next) {
		return nil
	}
	to, err := categoryName(ctx, next)
	if err != nil {
		return err
	}
	return RecordTaskActivity(ctx, task.ID, actor.ID, "moved", "moved this to "+to)
}
