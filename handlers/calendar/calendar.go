package calendar

import (
	"time"

	"app/handlers/hr"
	"app/handlers/projects"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Month struct {
	Month  string `json:"month"`
	Anchor string `json:"date"`
}

func (f *Month) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Month, rule.Max(7)), rule.Field(&f.Anchor, rule.Max(10)))
}

type task struct {
	ID        int64      `json:"id"`
	ProjectID int64      `json:"project_id"`
	Project   string     `json:"project"`
	Title     string     `json:"title"`
	Status    string     `json:"status"`
	Mine      bool       `json:"mine"`
	DueDate   *date.Date `json:"due_date"`
}

// Show renders one month of the team's task due dates, with the signed-in
// person's shifts and approved leave when the team's organization uses HR.
func Show(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Query[Month]()
	if err != nil {
		return web.Fail(err)
	}
	now := date.Now(r)
	anchor := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	if chosen, err := time.Parse("2006-01", input.Month); err == nil {
		anchor = chosen
	}
	if chosen, err := time.Parse(time.DateOnly, input.Anchor); err == nil {
		anchor = chosen
	}
	// Either calendar can place the anchor anywhere in its month. Include the surrounding grid weeks.
	from, to := anchor.AddDate(0, 0, -37).Format(time.DateOnly), anchor.AddDate(0, 0, 42).Format(time.DateOnly)

	tasks, err := db.Table("tasks as t").Join("projects as p", "p.id", "=", "t.project_id").
		WhereEq("p.team_id", team.ID).WhereBetween("t.due_date", from, to).
		Select("t.id", "t.project_id", "p.name as project", "t.title", "t.status", "t.due_date").
		SelectRaw("coalesce(t.assignee_id = ?, false) as mine", models.CurrentUser(r).ID).
		OrderBy("t.due_date").OrderBy("t.id").Limit(500).Get[task](r)
	if err != nil {
		return web.Fail(err)
	}
	shifts, leave, err := hr.MyCalendar(r, *team, from, to)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Calendar", inertia.Props{
		"team": team, "month": anchor.Format("2006-01"), "anchor": anchor.Format(time.DateOnly), "today": now.Format(time.DateOnly),
		"tasks": tasks, "shifts": shifts, "leave": leave,
	})
}
