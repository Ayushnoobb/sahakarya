package chatmessages

import (
	"app/actions"
	"app/handlers/chats"
	"app/handlers/taskfiles"
	"app/models"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewMessage struct {
	Body     string      `json:"body"`
	ClientID string      `json:"client_id"`
	File     *web.Upload `json:"file"`
}

func (f *NewMessage) Rules() validation.Rules {
	body := []validation.Rule{rule.Max(4000)}
	if f.File == nil {
		body = append(body, rule.Required)
	}
	return validation.For(f,
		rule.Field(&f.Body, body...),
		rule.Field(&f.ClientID, rule.Required, rule.UUID),
		rule.Field(&f.File, rule.Mimes(taskfiles.Types...), rule.Max(10240)),
	)
}
func Store(r *web.Request) *web.Response {
	_, room, err := chats.MemberRoom(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewMessage]()
	if err != nil {
		return web.Fail(err)
	}
	message := models.ChatMessage{ChatRoomID: room.ID, UserID: models.CurrentUser(r).ID, Body: input.Body, ClientID: input.ClientID}
	if input.File != nil {
		path, err := input.File.Store(r, storage.Use("local"), "chat-files")
		if err != nil {
			return web.Fail(err)
		}
		message.FileName, message.FilePath, message.FileSize = &input.File.Name, &path, &input.File.Size
	}
	if err := model.Create(r, &message); err != nil {
		if !db.IsUniqueViolation(err) {
			return web.Fail(err)
		}
		message, err = model.Query[models.ChatMessage]().WhereEq("chat_room_id", room.ID).WhereEq("user_id", models.CurrentUser(r).ID).WhereEq("client_id", input.ClientID).First(r)
		if err != nil {
			return web.Fail(err)
		}
	} else if err := actions.NotifyChatMentions(r, *room, message, *models.CurrentUser(r)); err != nil {
		return web.Fail(err)
	}
	message.User = models.CurrentUser(r)
	if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-rooms.%d", room.ID)), "message.created", map[string]any{"message": message}); err != nil {
		return web.Fail(err)
	}
	participants, err := model.Query[models.ChatParticipant]().WhereEq("chat_room_id", room.ID).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	for _, participant := range participants {
		if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-users.%d", participant.UserID)), "chat.updated", map[string]any{"team_id": room.TeamID}); err != nil {
			return web.Fail(err)
		}
	}
	return web.JSON(map[string]any{"message": message})
}

type MessageQuery struct {
	Before int64 `json:"before"`
	After  int64 `json:"after"`
}

func (f *MessageQuery) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Before, rule.Min(0)), rule.Field(&f.After, rule.Min(0)))
}
func Index(r *web.Request) *web.Response {
	_, room, err := chats.MemberRoom(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Query[MessageQuery]()
	if err != nil {
		return web.Fail(err)
	}
	query := model.Query[models.ChatMessage]().WhereEq("chat_room_id", room.ID).With("user")
	if input.After > 0 {
		query = query.WhereGt("id", input.After).OrderBy("id")
	} else {
		query = query.OrderByDesc("id")
		if input.Before > 0 {
			query = query.WhereLt("id", input.Before)
		}
	}
	messages, err := query.Limit(51).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	more := len(messages) > 50
	if more {
		messages = messages[:50]
	}
	if input.After == 0 {
		for i, j := 0, len(messages)-1; i < j; i, j = i+1, j-1 {
			messages[i], messages[j] = messages[j], messages[i]
		}
	}
	return web.JSON(map[string]any{"messages": messages, "hasMore": more})
}
