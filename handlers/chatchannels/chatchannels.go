package chatchannels

import (
	"app/actions"
	"app/handlers/chats"
	"app/models"
	"context"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewChannel struct {
	Name    string  `json:"name"`
	UserIDs []int64 `json:"user_ids"`
}

func (f *NewChannel) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(80)), rule.Field(&f.UserIDs, rule.Max(200), rule.Each(rule.Min(1), rule.Distinct)))
}
func Store(r *web.Request) *web.Response {
	team, err := chats.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewChannel]()
	if err != nil {
		return web.Fail(err)
	}
	room := models.ChatRoom{TeamID: team.ID, Kind: "channel", Name: input.Name, CreatedBy: models.CurrentUser(r).ID}
	token, _ := actions.NewInvitationToken()
	room.RoomKey = "channel:" + token
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := model.Query[models.Team]().WhereEq("id", team.ID).LockForUpdate().First(ctx); err != nil {
			return err
		}
		for _, id := range input.UserIDs {
			exists, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", id).Exists(ctx)
			if err != nil {
				return err
			}
			if !exists {
				var fields validation.Errors
				fields.Add("user_ids", "Choose members of this team.")
				return &web.InputError{Fields: fields}
			}
		}
		if err := model.Create(ctx, &room); err != nil {
			return err
		}
		if err := actions.AddChatParticipant(ctx, room.ID, models.CurrentUser(r).ID); err != nil {
			return err
		}
		for _, id := range input.UserIDs {
			if err := actions.AddChatParticipant(ctx, room.ID, id); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}
	participants, err := model.Query[models.ChatParticipant]().WhereEq("chat_room_id", room.ID).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	for _, p := range participants {
		if err := broadcast.Send(r, broadcast.Private(fmt.Sprintf("chat-users.%d", p.UserID)), "chat.updated", map[string]any{"team_id": team.ID}); err != nil {
			return web.Fail(err)
		}
	}
	inertia.Flash(r, "status", "Channel created.")
	return web.RedirectRoute("chats.show", "team", team.ID, "room", room.ID)
}
