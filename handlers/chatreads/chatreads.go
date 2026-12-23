package chatreads

import (
	"app/handlers/chats"
	"app/models"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type ReadPosition struct {
	MessageID int64 `json:"message_id"`
}

func (f *ReadPosition) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.MessageID, rule.Required, rule.Min(1)))
}
func Store(r *web.Request) *web.Response {
	_, room, err := chats.MemberRoom(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[ReadPosition]()
	if err != nil {
		return web.Fail(err)
	}
	_, err = model.Query[models.ChatMessage]().WhereEq("chat_room_id", room.ID).WhereEq("id", input.MessageID).First(r)
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	_, err = db.Table("chat_participants").WhereEq("chat_room_id", room.ID).WhereEq("user_id", userID).WhereLt("last_read_message_id", input.MessageID).Update(r, db.Values{"last_read_message_id": input.MessageID})
	if err != nil {
		return web.Fail(err)
	}
	if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-users.%d", userID)), "chat.updated", map[string]any{"team_id": room.TeamID}); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"ok": true})
}
