package actions

import (
	"app/models"
	"context"
	"fmt"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"strings"
)

// The caller holds the team lock when joining or creating a conversation.
func JoinGeneralChannel(ctx context.Context, teamID, userID int64) error {
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", teamID).WhereEq("room_key", "general").First(ctx)
	if db.IsNotFound(err) {
		room = models.ChatRoom{TeamID: teamID, Kind: "channel", Name: "general", RoomKey: "general", CreatedBy: userID}
		err = model.Create(ctx, &room)
	}
	if err != nil {
		return err
	}
	return AddChatParticipant(ctx, room.ID, userID)
}
func AddChatParticipant(ctx context.Context, roomID, userID int64) error {
	exists, err := model.Query[models.ChatParticipant]().WhereEq("chat_room_id", roomID).WhereEq("user_id", userID).Exists(ctx)
	if err != nil || exists {
		return err
	}
	return model.Create(ctx, &models.ChatParticipant{ChatRoomID: roomID, UserID: userID})
}
func DirectRoomKey(a, b int64) string {
	if a > b {
		a, b = b, a
	}
	return fmt.Sprintf("direct:%d:%d", a, b)
}
func CanAccessChat(ctx context.Context, userID, roomID int64) (bool, error) {
	room, err := model.Find[models.ChatRoom](ctx, roomID)
	if db.IsNotFound(err) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	teamMember, err := model.Query[models.TeamMembership]().WhereEq("team_id", room.TeamID).WhereEq("user_id", userID).Exists(ctx)
	if err != nil || !teamMember {
		return false, err
	}
	return model.Query[models.ChatParticipant]().WhereEq("chat_room_id", room.ID).WhereEq("user_id", userID).Exists(ctx)
}

// NotifyChatMentions tells each participant named with @Name in a message. The author is never told.
func NotifyChatMentions(ctx context.Context, room models.ChatRoom, message models.ChatMessage, actor models.User) error {
	if !strings.Contains(message.Body, "@") {
		return nil
	}
	participants, err := model.Query[models.ChatParticipant]().WhereEq("chat_room_id", room.ID).With("user").OrderBy("id").Get(ctx)
	if err != nil {
		return err
	}
	body := strings.ToLower(message.Body)
	excerpt := message.Body
	if len([]rune(excerpt)) > 140 {
		excerpt = string([]rune(excerpt)[:140]) + "…"
	}
	title := "You were mentioned in a direct message"
	if room.Kind == "channel" {
		title = "You were mentioned in #" + room.Name
	}
	for _, participant := range participants {
		if participant.UserID == actor.ID || participant.User == nil || !strings.Contains(body, "@"+strings.ToLower(participant.User.Name)) {
			continue
		}
		item := models.TaskNotification{
			UserID: participant.UserID, TeamID: room.TeamID, Kind: "mentioned", Title: title,
			Body: actor.Name + ": " + excerpt, URL: fmt.Sprintf("/teams/%d/chats/%d", room.TeamID, room.ID),
		}
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
		if err := broadcast.Send(ctx, broadcast.Private(fmt.Sprintf("chat-users.%d", participant.UserID)), "notifications.updated", map[string]any{"id": item.ID}); err != nil {
			return err
		}
	}
	return nil
}
