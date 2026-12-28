package chats

import (
	"app/actions"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func MemberTeam(r *web.Request) (*models.Team, error) {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return nil, err
	}
	_, err = model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", models.CurrentUser(r).ID).First(r)
	return &team, err
}
func MemberRoom(r *web.Request) (*models.Team, *models.ChatRoom, error) {
	team, err := MemberTeam(r)
	if err != nil {
		return nil, nil, err
	}
	room, err := model.FromRoute[models.ChatRoom](r, "room")
	if err != nil {
		return nil, nil, err
	}
	if room.TeamID != team.ID {
		return nil, nil, &db.NotFoundError{}
	}
	allowed, err := actions.CanAccessChat(r, models.CurrentUser(r).ID, room.ID)
	if err != nil {
		return nil, nil, err
	}
	if !allowed {
		return nil, nil, &db.NotFoundError{}
	}
	return team, &room, nil
}
func Show(r *web.Request) *web.Response {
	team, room, err := MemberRoom(r)
	if err != nil {
		return web.Fail(err)
	}
	messages, err := model.Query[models.ChatMessage]().WhereEq("chat_room_id", room.ID).With("user").OrderByDesc("id").Limit(51).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	more := len(messages) > 50
	if more {
		messages = messages[:50]
	}
	for i, j := 0, len(messages)-1; i < j; i, j = i+1, j-1 {
		messages[i], messages[j] = messages[j], messages[i]
	}
	participants, err := model.Query[models.ChatParticipant]().WhereEq("chat_room_id", room.ID).With("user").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	name := room.Name
	members := make([]map[string]any, 0, len(participants))
	for _, p := range participants {
		members = append(members, map[string]any{"id": p.UserID, "name": p.User.Name})
		if room.Kind == "direct" && p.UserID != models.CurrentUser(r).ID {
			name = p.User.Name
		}
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Chat/Show", inertia.Props{"team": team, "room": map[string]any{"id": room.ID, "name": name, "kind": room.Kind, "memberCount": len(participants), "members": members}, "messages": messages, "hasOlder": more})
}

func Index(r *web.Request) *web.Response {
	team, err := MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	rooms, err := actions.ChatNavigation(r, []int64{team.ID}, models.CurrentUser(r).ID)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"rooms": rooms})
}
