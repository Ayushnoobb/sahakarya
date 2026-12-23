package notificationreads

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

type Read struct {
	ThroughID int64 `json:"through_id"`
}

func (f *Read) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.ThroughID, rule.Required, rule.Min(1)))
}
func Store(r *web.Request) *web.Response {
	input, err := r.Validate[Read]()
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	_, err = model.Query[models.TaskNotification]().WhereEq("user_id", userID).Where("id", "<=", input.ThroughID).WhereNull("read_at").Update(r, db.Values{"read_at": date.Now(r)})
	if err != nil {
		return web.Fail(err)
	}
	if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-users.%d", userID)), "notifications.updated", map[string]any{}); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"ok": true})
}
