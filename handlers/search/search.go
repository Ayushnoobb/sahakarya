package search

import (
	"strings"
	"time"

	"app/handlers/projects"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Terms struct {
	Q string `json:"q"`
}

func (f *Terms) Rules() validation.Rules {
	f.Q = strings.TrimSpace(f.Q)
	return validation.For(f, rule.Field(&f.Q, rule.Max(100)))
}

type task struct {
	ID        int64  `json:"id"`
	ProjectID int64  `json:"project_id"`
	Project   string `json:"project"`
	Title     string `json:"title"`
	Status    string `json:"status"`
}

type message struct {
	ID        int64     `json:"id"`
	RoomID    int64     `json:"room_id"`
	Body      string    `json:"body"`
	Author    string    `json:"author"`
	CreatedAt time.Time `json:"created_at"`
}

// Index searches task text across the team and message text in the
// conversations the signed-in person takes part in.
func Index(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Query[Terms]()
	if err != nil {
		return web.Fail(err)
	}
	if len([]rune(input.Q)) < 2 {
		return web.JSON(map[string]any{"tasks": []task{}, "messages": []message{}})
	}
	pattern := "%" + strings.NewReplacer(`\`, `\\`, "%", `\%`, "_", `\_`).Replace(input.Q) + "%"

	tasks, err := db.Table("tasks as t").Join("projects as p", "p.id", "=", "t.project_id").
		WhereEq("p.team_id", team.ID).
		WhereGroup(func(group *db.Query) *db.Query {
			return group.WhereLike("t.title", pattern, false).OrWhereLike("t.description", pattern, false)
		}).
		Select("t.id", "t.project_id", "p.name as project", "t.title", "t.status").
		OrderByDesc("t.updated_at").Limit(8).Get[task](r)
	if err != nil {
		return web.Fail(err)
	}
	messages, err := db.Table("chat_messages as cm").
		Join("chat_rooms as cr", "cr.id", "=", "cm.chat_room_id").
		Join("chat_participants as cp", "cp.chat_room_id", "=", "cr.id").
		Join("users as u", "u.id", "=", "cm.user_id").
		WhereEq("cr.team_id", team.ID).WhereEq("cp.user_id", models.CurrentUser(r).ID).
		WhereLike("cm.body", pattern, false).
		Select("cm.id", "cm.chat_room_id as room_id", "cm.body", "u.name as author", "cm.created_at").
		OrderByDesc("cm.id").Limit(8).Get[message](r)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"tasks": tasks, "messages": messages})
}
