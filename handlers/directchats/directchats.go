package directchats

import (
	"app/actions"
	"app/handlers/chats"
	"app/models"
	"context"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewDirect struct {
	UserID int64 `json:"user_id"`
}

func (f *NewDirect) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.UserID, rule.Required, rule.Min(1)))
}
func Store(r *web.Request) *web.Response {
	team, err := chats.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewDirect]()
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if input.UserID == user.ID {
		return web.Invalid("user_id", "Choose another team member.")
	}
	var room models.ChatRoom
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := model.Query[models.Team]().WhereEq("id", team.ID).LockForUpdate().First(ctx); err != nil {
			return err
		}
		if _, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", input.UserID).First(ctx); err != nil {
			return err
		}
		room, err = model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).WhereEq("room_key", actions.DirectRoomKey(user.ID, input.UserID)).First(ctx)
		if db.IsNotFound(err) {
			room = models.ChatRoom{TeamID: team.ID, Kind: "direct", Name: "Direct message", RoomKey: actions.DirectRoomKey(user.ID, input.UserID), CreatedBy: user.ID}
			err = model.Create(ctx, &room)
		}
		if err != nil {
			return err
		}
		for _, id := range []int64{user.ID, input.UserID} {
			if err := actions.AddChatParticipant(ctx, room.ID, id); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}
	if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-users.%d", input.UserID)), "chat.updated", map[string]any{"team_id": team.ID}); err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("chats.show", "team", team.ID, "room", room.ID)
}
