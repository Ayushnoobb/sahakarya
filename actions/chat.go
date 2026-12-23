package actions

import (
	"app/models"
	"context"
	"fmt"
	"go.laravel.com/db"
	"go.laravel.com/model"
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
