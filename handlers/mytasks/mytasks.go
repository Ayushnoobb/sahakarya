package mytasks

import (
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

type task struct {
	ID        int64      `json:"id"`
	ProjectID int64      `json:"project_id"`
	Project   string     `json:"project"`
	TeamID    int64      `json:"team_id"`
	Team      string     `json:"team"`
	Title     string     `json:"title"`
	Status    string     `json:"status"`
	Priority  string     `json:"priority"`
	DueDate   *date.Date `json:"due_date"`
}

// Index lists the signed-in person's open tasks from every workspace they belong to.
func Index(r *web.Request) *web.Response {
	userID := models.CurrentUser(r).ID
	tasks, err := db.Table("tasks as t").
		Join("projects as p", "p.id", "=", "t.project_id").
		Join("teams as tm", "tm.id", "=", "p.team_id").
		Join("team_memberships as m", "m.team_id", "=", "p.team_id").
		WhereEq("m.user_id", userID).
		WhereEq("t.assignee_id", userID).
		Where("t.status", "<>", "completed").
		Select("t.id", "t.project_id", "p.name as project", "p.team_id", "tm.name as team", "t.title", "t.status", "t.priority", "t.due_date").
		OrderByRaw("t.due_date asc nulls last").
		OrderByDesc("t.id").
		Limit(200).
		Get[task](r)
	if err != nil {
		return web.Fail(err)
	}
	teamID, _ := r.Session().Value[int64]("current_team_id")
	return inertia.Render("MyTasks", inertia.Props{"tasks": tasks, "teamId": teamID, "today": date.Today(r)})
}
