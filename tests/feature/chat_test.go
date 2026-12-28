package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
	"fmt"
	"go.laravel.com/broadcasttest"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"net/url"
	"strings"
	"testing"
	"time"
)

func TestTeamMembersAutomaticallyJoinGeneral(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	invitee := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Chat team")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	token, digest := actions.NewInvitationToken()
	invitation := models.TeamInvitation{TeamID: team.ID, Email: invitee.Email, TokenHash: digest, ExpiresAt: date.Now(client.Context()).Add(time.Hour)}
	if err := model.Create(client.Context(), &invitation); err != nil {
		t.Fatal(err)
	}
	if _, err := actions.AcceptInvitation(client.Context(), &invitee, token); err != nil {
		t.Fatal(err)
	}
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).WhereEq("room_key", "general").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	for _, id := range []int64{owner.ID, member.ID, invitee.ID} {
		client.AssertDatabaseHas("chat_participants", db.Values{"chat_room_id": room.ID, "user_id": id})
	}
	client.AssertDatabaseCount("chat_rooms", 1)
	client.AssertDatabaseCount("chat_participants", 3)
}
func TestPrivateChannelsAndDirectMessages(t *testing.T) {
	client := tests.New(t)
	broadcasttest.New(client)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	excluded := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	other, err := actions.CreateTeam(client.Context(), outsider.ID, "Other")
	if err != nil {
		t.Fatal(err)
	}
	for _, id := range []int64{member.ID, excluded.ID} {
		if _, err := actions.JoinTeam(client.Context(), id, team.Code); err != nil {
			t.Fatal(err)
		}
	}
	base := fmt.Sprintf("/teams/%d", team.ID)
	client.Post(base+"/channels", url.Values{}).AssertRedirect("/login")
	client.ActingAs(&outsider).Post(base+"/channels", url.Values{"name": {"Private"}}).AssertStatus(404)
	browser := client.ActingAs(&owner)
	browser.Post(base+"/channels", url.Values{"name": {"Private"}, "user_ids[]": {fmt.Sprint(outsider.ID)}}).AssertInvalid("user_ids")
	browser.Post(base+"/channels", url.Values{"name": {" "}}).AssertInvalid("name")
	browser.Post(base+"/channels", url.Values{"name": {"Design"}, "user_ids[]": {fmt.Sprint(member.ID)}}).AssertOK().AssertInertia("Chat/Show")
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).WhereEq("name", "Design").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("%s/chats/%d", base, room.ID)
	client.ActingAs(&member).Get(path).AssertOK().AssertInertia("Chat/Show").AssertProp("room.memberCount", 2)
	client.ActingAs(&excluded).Get(path).AssertStatus(404)
	client.ActingAs(&outsider).Get(path).AssertStatus(404)
	browser.Get(fmt.Sprintf("/teams/%d/chats/%d", other.ID, room.ID)).AssertStatus(404)
	client.ActingAs(&excluded).Get("/profile").AssertPropMissing("chatRooms.1")
	browser.Post(base+"/direct-messages", url.Values{"user_id": {fmt.Sprint(member.ID)}}).AssertOK().AssertInertia("Chat/Show")
	client.ActingAs(&member).Post(base+"/direct-messages", url.Values{"user_id": {fmt.Sprint(owner.ID)}}).AssertOK().AssertInertia("Chat/Show")
	direct, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).WhereEq("kind", "direct").Get(client.Context())
	if err != nil || len(direct) != 1 {
		t.Fatalf("direct rooms %v: %v", direct, err)
	}
	client.ActingAs(&excluded).Get(fmt.Sprintf("%s/chats/%d", base, direct[0].ID)).AssertStatus(404)
	browser.Post(base+"/direct-messages", url.Values{"user_id": {fmt.Sprint(outsider.ID)}}).AssertStatus(404)
	browser.Post(base+"/direct-messages", url.Values{"user_id": {fmt.Sprint(owner.ID)}}).AssertInvalid("user_id")
}
func TestChatMessagesBroadcastAndRecoverHistory(t *testing.T) {
	client := tests.New(t)
	broadcasts := broadcasttest.New(client)
	user := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/chats/%d/messages", team.ID, room.ID)
	input := map[string]any{"body": "Hello team", "client_id": "10000000-0000-4000-8000-000000000001", "user_id": outsider.ID}
	client.ActingAs(&outsider).PostJSON(path, input).AssertStatus(404)
	browser := client.ActingAs(&user)
	browser.PostJSON(path, input).AssertOK().AssertJSONPath("message.body", "Hello team").AssertJSONPath("message.user_id", user.ID).AssertJSONMissingPath("message.user.password")
	browser.PostJSON(path, input).AssertOK()
	client.AssertDatabaseCount("chat_messages", 1)
	sent := broadcasts.Named("message.created")
	if len(sent) != 2 || sent[0].Channels[0].Name() == "" {
		t.Fatalf("missing broadcasts: %v", sent)
	}
	browser.PostJSON(path, map[string]any{"body": " ", "client_id": "bad"}).AssertStatus(422)
	browser.PostJSON(path, map[string]any{"body": strings.Repeat("x", 4001), "client_id": "10000000-0000-4000-8000-000000000002"}).AssertStatus(422)
	first, err := model.Query[models.ChatMessage]().WhereEq("chat_room_id", room.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 55; i++ {
		message := models.ChatMessage{ChatRoomID: room.ID, UserID: user.ID, Body: fmt.Sprint(i), ClientID: fmt.Sprintf("10000000-0000-4000-8000-%012d", i+2)}
		if err := model.Create(client.Context(), &message); err != nil {
			t.Fatal(err)
		}
	}
	browser.GetJSON(path).AssertJSONCount("messages", 50).AssertJSONPath("hasMore", true)
	browser.GetJSON(fmt.Sprintf("%s?after=%d", path, first.ID)).AssertJSONCount("messages", 50).AssertJSONPath("hasMore", true)
	browser.GetJSON(fmt.Sprintf("%s?before=%d", path, first.ID+1)).AssertJSONCount("messages", 1).AssertJSONPath("hasMore", false)
	client.ActingAs(&outsider).GetJSON(path).AssertStatus(404)
}
func TestChatSocketAuthorization(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{"BROADCAST_CONNECTION": "reverb", "REVERB_APP_ID": "test", "REVERB_APP_KEY": "test-key", "REVERB_APP_SECRET": "test-secret"}))
	user := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), user.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	values := url.Values{"socket_id": {"123.456"}, "channel_name": {fmt.Sprintf("private-chat-rooms.%d", room.ID)}}
	client.ActingAs(&user).Post("/broadcasting/auth", values).AssertOK()
	client.ActingAs(&outsider).Post("/broadcasting/auth", values).AssertStatus(403)
	values.Set("channel_name", fmt.Sprintf("private-chat-users.%d", user.ID))
	client.ActingAs(&user).Post("/broadcasting/auth", values).AssertOK()
	client.ActingAs(&outsider).Post("/broadcasting/auth", values).AssertStatus(403)
}

func TestChatUnreadCountsAndReadAuthorization(t *testing.T) {
	client := tests.New(t)
	broadcasts := broadcasttest.New(client)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Unread team")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.JoinTeam(client.Context(), member.ID, team.Code); err != nil {
		t.Fatal(err)
	}
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	base := fmt.Sprintf("/teams/%d/chats", team.ID)
	path := fmt.Sprintf("%s/%d", base, room.ID)
	client.ActingAs(&owner).PostJSON(path+"/messages", map[string]any{"body": "New message", "client_id": "20000000-0000-4000-8000-000000000001"}).AssertOK()
	if len(broadcasts.Named("chat.updated")) != 2 {
		t.Fatal("both participants must receive sidebar updates")
	}
	client.ActingAs(&member).GetJSON(base).AssertJSONPath("rooms.0.unread_count", 1)
	client.ActingAs(&owner).GetJSON(base).AssertJSONPath("rooms.0.unread_count", 0)
	message, err := model.Query[models.ChatMessage]().WhereEq("chat_room_id", room.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&outsider).GetJSON(base).AssertStatus(404)
	client.ActingAs(&outsider).PostJSON(path+"/read", map[string]any{"message_id": message.ID}).AssertStatus(404)
	client.ActingAs(&member).PostJSON(path+"/read", map[string]any{"message_id": 0}).AssertStatus(422)
	client.ActingAs(&member).PostJSON(path+"/read", map[string]any{"message_id": message.ID}).AssertOK()
	client.ActingAs(&member).GetJSON(base).AssertJSONPath("rooms.0.unread_count", 0)
	client.AssertDatabaseHas("chat_participants", db.Values{"chat_room_id": room.ID, "user_id": member.ID, "last_read_message_id": message.ID})
	// A stale acknowledgement must not move the read position backwards.
	second := models.ChatMessage{ChatRoomID: room.ID, UserID: owner.ID, Body: "Second", ClientID: "20000000-0000-4000-8000-000000000002"}
	if err := model.Create(client.Context(), &second); err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&member).PostJSON(path+"/read", map[string]any{"message_id": second.ID}).AssertOK()
	client.ActingAs(&member).PostJSON(path+"/read", map[string]any{"message_id": message.ID}).AssertOK()
	client.AssertDatabaseHas("chat_participants", db.Values{"chat_room_id": room.ID, "user_id": member.ID, "last_read_message_id": second.ID})
	other, err := actions.CreateTeam(client.Context(), owner.ID, "Other")
	if err != nil {
		t.Fatal(err)
	}
	otherRoom, err := model.Query[models.ChatRoom]().WhereEq("team_id", other.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	foreign := models.ChatMessage{ChatRoomID: otherRoom.ID, UserID: owner.ID, Body: "Private", ClientID: "20000000-0000-4000-8000-000000000003"}
	if err := model.Create(client.Context(), &foreign); err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&member).PostJSON(path+"/read", map[string]any{"message_id": foreign.ID}).AssertStatus(404)
}

func TestChatMentionsNotifyThePeopleNamed(t *testing.T) {
	client := tests.New(t)
	broadcasttest.New(client)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	bystander := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	for _, user := range []models.User{member, bystander} {
		if _, err := actions.JoinTeam(client.Context(), user.ID, team.Code); err != nil {
			t.Fatal(err)
		}
	}
	room, err := model.Query[models.ChatRoom]().WhereEq("team_id", team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/chats/%d", team.ID, room.ID)
	input := map[string]any{"body": fmt.Sprintf("@%s and @%s, can you check this?", strings.ToLower(member.Name), owner.Name), "client_id": "10000000-0000-4000-8000-000000000001"}
	browser := client.ActingAs(&owner)
	browser.PostJSON(path+"/messages", input).AssertOK()
	browser.PostJSON(path+"/messages", input).AssertOK()

	client.AssertDatabaseCount("task_notifications", 1)
	client.AssertDatabaseHas("task_notifications", db.Values{"user_id": member.ID, "team_id": team.ID, "kind": "mentioned", "title": "You were mentioned in #" + room.Name, "url": path})
	client.ActingAs(&member).Get("/notifications").AssertOK().AssertJSONPath("unread_count", 1).AssertJSONPath("items.0.task_id", nil)
	client.ActingAs(&bystander).Get("/notifications").AssertOK().AssertJSONPath("unread_count", 0)
}
