package notifications

import (
	"app/models"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Page struct {
	Before int64 `json:"before"`
}

func (p *Page) Rules() validation.Rules { return validation.For(p, rule.Field(&p.Before, rule.Min(0))) }

func Index(r *web.Request) *web.Response {
	input, err := r.Query[Page]()
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	teams := model.Query[models.TeamMembership]().WhereEq("user_id", userID).Select("team_id")
	query := model.Query[models.TaskNotification]().WhereEq("user_id", userID).WhereIn("team_id", teams)
	count, err := query.WhereNull("read_at").Count(r)
	if err != nil {
		return web.Fail(err)
	}
	history := model.Query[models.TaskNotification]().WhereEq("user_id", userID).WhereIn("team_id", teams).OrderByDesc("id")
	if input.Before > 0 {
		history = history.WhereLt("id", input.Before)
	}
	items, err := history.Limit(21).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	more := len(items) > 20
	if more {
		items = items[:20]
	}
	return web.JSON(map[string]any{"items": items, "unread_count": count, "has_more": more})
}

func Update(r *web.Request) *web.Response {
	id, err := r.PathInt("notification")
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	item, err := model.Query[models.TaskNotification]().WhereEq("id", id).WhereEq("user_id", userID).First(r)
	if err != nil {
		return web.Fail(err)
	}
	if item.ReadAt == nil {
		if err := model.Update(r, &item, db.Values{"read_at": date.Now(r)}); err != nil {
			return web.Fail(err)
		}
	}
	if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-users.%d", userID)), "notifications.updated", map[string]any{}); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"ok": true})
}
