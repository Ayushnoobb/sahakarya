package projecttasks

import (
	"app/actions"
	"app/handlers/projects"
	"app/models"
	"context"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"log/slog"
	"strconv"
	"strings"
)

type NewTask struct {
	AssigneeID  *int64        `json:"assignee_id"`
	AssigneeIDs []int64       `json:"assignee_ids"`
	Priority    string        `json:"priority"`
	DueDate     *date.Date    `json:"due_date"`
	Pictures    []*web.Upload `json:"pictures"`

	CategoryID  *int64  `json:"category_id"`
	Title       string  `json:"title"`
	Description *string `json:"description"`
	Tags        string  `json:"tags"`
	ReportedBy  string  `json:"reported_by"`
	Status      string  `json:"status"`
}

func (f *NewTask) Rules(r *web.Request) (validation.Rules, error) {
	projectID, err := r.PathInt("project")
	if err != nil {
		return validation.Rules{}, err
	}
	return validation.For(f,
		rule.Field(&f.CategoryID, model.Exists[models.Category]().Where("project_id", projectID)),
		rule.Field(&f.Priority, rule.In("low", "medium", "high", "urgent")),
		rule.Field(&f.Pictures, rule.Max(5), rule.Each(rule.Image, rule.Mimes("jpg", "jpeg", "png", "webp"), rule.Max(5120))),
		rule.Field(&f.Title, rule.Required, rule.Max(200)),
		rule.Field(&f.Description, rule.Max(4000)),
		rule.Field(&f.Status, rule.In("todo", "in_progress", "in_review", "completed", "pending", "blocked")),
	), nil
}

type TaskUpdate struct {
	Title       validation.Sometimes[string]     `json:"title"`
	Description validation.Sometimes[*string]    `json:"description"`
	AssigneeID  validation.Sometimes[*int64]     `json:"assignee_id"`
	AssigneeIDs validation.Sometimes[[]int64]    `json:"assignee_ids"`
	Priority    validation.Sometimes[string]     `json:"priority"`
	DueDate     validation.Sometimes[*date.Date] `json:"due_date"`
	Status      validation.Sometimes[string]     `json:"status"`
	Tags        validation.Sometimes[*string]    `json:"tags"`
	ReportedBy  validation.Sometimes[*string]    `json:"reported_by"`
	teamID      int64
}

func (f *TaskUpdate) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(200)),
		rule.Field(&f.Description, rule.Max(4000)),
		rule.Field(&f.AssigneeID, rule.Exists("team_memberships", "user_id").Where("team_id", f.teamID)),
		rule.Field(&f.Priority, rule.Required, rule.In("low", "medium", "high", "urgent")),
		rule.Field(&f.Status, rule.Required, rule.In("todo", "in_progress", "in_review", "completed", "pending", "blocked")),
	)
}

func Index(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	tasks, err := model.Query[models.Task]().WhereEq("project_id", project.ID).With("assignee", "images").OrderBy("position").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	categories, err := model.Query[models.Category]().WhereEq("project_id", project.ID).OrderBy("position").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	memberships, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).With("user").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	assignees := make([]map[string]any, 0, len(memberships))
	for _, membership := range memberships {
		assignees = append(assignees, map[string]any{"id": membership.UserID, "name": membership.User.Name})
	}
	r.Session().Put("current_team_id", team.ID)
	used, people := make([]string, 0, len(tasks)), make([]string, 0, len(memberships)+len(tasks))
	for _, membership := range memberships {
		people = append(people, membership.User.Name)
	}
	for _, task := range tasks {
		used = append(used, task.Tags)
		people = append(people, task.ReportedBy)
	}
	return inertia.Render("Projects/Show", inertia.Props{
		"team": team, "project": project, "tasks": tasks, "categories": categories, "assignees": assignees,
		"tags": distinctTags(used), "reporters": distinctTags(people),
	})
}
func Store(r *web.Request) *web.Response {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewTask]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Status == "" {
		input.Status = "todo"
	}
	if input.AssigneeID != nil {
		exists, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", *input.AssigneeID).Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if !exists {
			return web.Invalid("assignee_id", "Choose a member of this team.")
		}
	}
	if len(input.AssigneeIDs) > 0 {
		count, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereIn("user_id", input.AssigneeIDs).Count(r)
		if err != nil || count != len(input.AssigneeIDs) {
			return web.Invalid("assignee_ids", "Choose only members of this team.")
		}
		input.AssigneeID = &input.AssigneeIDs[0]
	}
	if input.Priority == "" {
		input.Priority = "medium"
	}
	if err := createTask(r, project.ID, input); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Task created.")
	return web.RedirectRoute("projects.show", "team", team.ID, "project", project.ID)
}

func joinAssigneeIDs(ids []int64) string {
	values := make([]string, len(ids))
	for i, id := range ids {
		values[i] = strconv.FormatInt(id, 10)
	}
	return strings.Join(values, ",")
}
func Update(r *web.Request) *web.Response {
	teamID, projectID, task, err := memberTask(r)
	if err != nil {
		return web.Fail(err)
	}
	input := TaskUpdate{teamID: teamID}
	if err := r.ValidateInto(&input); err != nil {
		return web.Fail(err)
	}
	if ids, ok := input.AssigneeIDs.Get(); ok && len(ids) > 0 {
		count, err := model.Query[models.TeamMembership]().WhereEq("team_id", teamID).WhereIn("user_id", ids).Count(r)
		if err != nil {
			return web.Fail(err)
		}
		if count != len(ids) {
			return web.Invalid("assignee_ids", "Choose only members of this team.")
		}
	}
	if err := db.Transaction(r, func(ctx context.Context) error {
		locked, err := model.Query[models.Task]().WhereEq("id", task.ID).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		assignee, assigned := input.AssigneeID.Get()
		notify := assigned && assignee != nil && (locked.AssigneeID == nil || *locked.AssigneeID != *assignee)
		before := locked
		values := db.Values{
			"title": input.Title, "description": input.Description, "assignee_id": input.AssigneeID,
			"priority": input.Priority, "due_date": input.DueDate, "status": input.Status,
		}
		if ids, ok := input.AssigneeIDs.Get(); ok {
			if len(ids) > 0 {
				values["assignee_id"] = ids[0]
			}
			values["assignee_ids"] = joinAssigneeIDs(ids)
		}
		if tags, ok := input.Tags.Get(); ok {
			values["tags"] = normalizeTags(clearable(tags))
		}
		if reporters, ok := input.ReportedBy.Get(); ok {
			values["reported_by"] = normalizeTags(clearable(reporters))
		}
		if err := model.Update(ctx, &locked, values); err != nil {
			return err
		}
		if err := actions.RecordTaskChanges(ctx, before, locked, *models.CurrentUser(r)); err != nil {
			return err
		}
		if notify {
			if err := actions.NotifyTaskAssigned(ctx, locked, *models.CurrentUser(r)); err != nil {
				return err
			}
		}
		if before.Status != "completed" && locked.Status == "completed" {
			return actions.NotifyTaskCompleted(ctx, locked, *models.CurrentUser(r))
		}
		return nil
	}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Task updated.")
	return web.RedirectRoute("projects.show", "team", teamID, "project", projectID)
}

func Destroy(r *web.Request) *web.Response {
	teamID, projectID, task, err := memberTask(r)
	if err != nil {
		return web.Fail(err)
	}
	images, err := model.Query[models.TaskImage]().WhereEq("task_id", task.ID).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	files, err := model.Query[models.TaskFile]().WhereEq("task_id", task.ID).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, &task); err != nil {
		return web.Fail(err)
	}
	for _, image := range images {
		if err := storage.Use("local").Delete(context.WithoutCancel(r), image.Path); err != nil {
			slog.WarnContext(r, "Could not remove deleted task image", "image_id", image.ID, "error", err)
		}
	}
	for _, file := range files {
		if err := storage.Use("local").Delete(context.WithoutCancel(r), file.Path); err != nil {
			slog.WarnContext(r, "Could not remove deleted task file", "file_id", file.ID, "error", err)
		}
	}
	inertia.Flash(r, "status", "Task deleted.")
	return web.RedirectRoute("projects.show", "team", teamID, "project", projectID)
}

// An emptied field arrives as null rather than "".
func clearable(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func normalizeTags(value string) string {
	return strings.Join(distinctTags([]string{value}), ", ")
}

// Tags are stored comma separated, so a name with a comma in it ("Karki, Asha") becomes two entries.
func distinctTags(lists []string) []string {
	seen := map[string]bool{}
	tags := make([]string, 0)
	for _, list := range lists {
		for _, tag := range strings.Split(list, ",") {
			tag = strings.TrimSpace(tag)
			if tag != "" && len(tag) <= 40 && !seen[tag] {
				seen[tag] = true
				tags = append(tags, tag)
			}
		}
	}
	return tags
}

func memberTask(r *web.Request) (int64, int64, models.Task, error) {
	team, project, err := projects.MemberProject(r)
	if err != nil {
		return 0, 0, models.Task{}, err
	}
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return 0, 0, models.Task{}, err
	}
	if task.ProjectID != project.ID {
		return 0, 0, models.Task{}, &db.NotFoundError{Table: "tasks"}
	}
	return team.ID, project.ID, task, nil
}

type TaskCategory struct {
	CategoryID *int64 `json:"category_id"`
}

func (f *TaskCategory) Rules(r *web.Request) (validation.Rules, error) {
	projectID, err := r.PathInt("project")
	if err != nil {
		return validation.Rules{}, err
	}
	return validation.For(f, rule.Field(&f.CategoryID, model.Exists[models.Category]().Where("project_id", projectID))), nil
}
