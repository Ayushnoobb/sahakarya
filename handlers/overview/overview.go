package overview

import (
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/actions"
	"app/handlers/hr"
	"app/handlers/projects"
	"app/models"
)

type workload struct {
	Open      int64 `json:"open"`
	Overdue   int64 `json:"overdue"`
	DueSoon   int64 `json:"due_soon"`
	Completed int64 `json:"completed"`
}

type assignedTask struct {
	ID        int64      `json:"id"`
	ProjectID int64      `json:"project_id"`
	Project   string     `json:"project"`
	Title     string     `json:"title"`
	Status    string     `json:"status"`
	Priority  string     `json:"priority"`
	DueDate   *date.Date `json:"due_date"`
}

type statusCount struct {
	Status string `json:"status"`
	Total  int64  `json:"total"`
}

type recentTask struct {
	ID        int64     `json:"id"`
	ProjectID int64     `json:"project_id"`
	Project   string    `json:"project"`
	Title     string    `json:"title"`
	Status    string    `json:"status"`
	Assignee  *string   `json:"assignee"`
	UpdatedAt time.Time `json:"updated_at"`
}

func Show(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	today := date.Today(r)

	summary, err := teamTasks(team.ID).
		WhereEq("t.assignee_id", userID).
		SelectRaw("count(*) filter (where t.status <> 'completed') as open").
		SelectRaw("count(*) filter (where t.status <> 'completed' and t.due_date < ?) as overdue", today).
		SelectRaw("count(*) filter (where t.status <> 'completed' and t.due_date between ? and ?) as due_soon", today, today.AddDays(7)).
		SelectRaw("count(*) filter (where t.status = 'completed') as completed").
		First[workload](r)
	if err != nil {
		return web.Fail(err)
	}
	assigned, err := teamTasks(team.ID).
		WhereEq("t.assignee_id", userID).
		Where("t.status", "<>", "completed").
		Select("t.id", "t.project_id", "p.name as project", "t.title", "t.status", "t.priority", "t.due_date").
		OrderByRaw("t.due_date asc nulls last").
		OrderByDesc("t.id").
		Limit(8).
		Get[assignedTask](r)
	if err != nil {
		return web.Fail(err)
	}
	statuses, err := teamTasks(team.ID).
		Select("t.status").
		SelectRaw("count(*) as total").
		GroupBy("t.status").
		Get[statusCount](r)
	if err != nil {
		return web.Fail(err)
	}
	recent, err := teamTasks(team.ID).
		LeftJoin("users as u", "u.id", "=", "t.assignee_id").
		Select("t.id", "t.project_id", "p.name as project", "t.title", "t.status", "u.name as assignee", "t.updated_at").
		OrderByDesc("t.updated_at").
		OrderByDesc("t.id").
		Limit(6).
		Get[recentTask](r)
	if err != nil {
		return web.Fail(err)
	}
	progress, err := actions.TeamProjectProgress(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	members, err := db.Table("team_memberships").WhereEq("team_id", team.ID).Count(r)
	if err != nil {
		return web.Fail(err)
	}

	myDay, err := hr.MyDay(r, *team)
	if err != nil {
		return web.Fail(err)
	}

	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Overview", inertia.Props{
		"team": team, "workload": summary, "assigned": assigned, "statuses": statuses,
		"recent": recent, "progress": progress, "memberCount": members, "myDay": myDay,
	})
}

func teamTasks(teamID int64) *db.Query {
	return db.Table("tasks as t").Join("projects as p", "p.id", "=", "t.project_id").WhereEq("p.team_id", teamID)
}
