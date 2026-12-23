package actions

import (
	"app/models"
	"context"
	"go.laravel.com/db"
	"go.laravel.com/model"
)

func ChatNavigation(ctx context.Context, teamIDs []int64, userID int64) ([]map[string]any, error) {
	rooms, err := model.Query[models.ChatRoom]().WhereIn("team_id", teamIDs).WhereIn("id", model.Query[models.ChatParticipant]().WhereEq("user_id", userID).Select("chat_room_id")).With("participants.user").OrderBy("id").Get(ctx)
	if err != nil {
		return nil, err
	}
	unreadQuery := db.Table("chat_messages").SelectRaw("count(*)").WhereColumn("chat_messages.chat_room_id", "=", "chat_participants.chat_room_id").WhereColumn("chat_messages.id", ">", "chat_participants.last_read_message_id").Where("chat_messages.user_id", "!=", userID)
	counts, err := db.Table("chat_participants").WhereEq("user_id", userID).Select("chat_room_id").SelectSub(unreadQuery, "unread_count").Get[struct {
		ChatRoomID  int64
		UnreadCount int64
	}](ctx)
	if err != nil {
		return nil, err
	}
	unread := map[int64]int64{}
	for _, count := range counts {
		unread[count.ChatRoomID] = count.UnreadCount
	}
	navigation := make([]map[string]any, 0, len(rooms))
	for _, room := range rooms {
		name := room.Name
		if room.Kind == "direct" {
			for _, p := range room.Participants {
				if p.UserID != userID && p.User != nil {
					name = p.User.Name
				}
			}
		}
		navigation = append(navigation, map[string]any{"id": room.ID, "team_id": room.TeamID, "name": name, "kind": room.Kind, "unread_count": unread[room.ID]})
	}
	return navigation, nil
}
