package migrations

import (
	"app/actions"
	"context"
	"go.laravel.com/db"
	"go.laravel.com/schema"
)

func createChatTables(ctx context.Context) error {
	if err := schema.Create(ctx, "chat_rooms", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.String("kind").Length(16)
		t.String("name").Length(80)
		t.String("room_key").Length(100)
		t.ForeignID("created_by").References("users").CascadeOnDelete()
		t.Timestamps()
		t.Unique("team_id", "room_key")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "chat_participants", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("chat_room_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Constrained().CascadeOnDelete()
		t.Timestamps()
		t.Unique("chat_room_id", "user_id")
		t.Index("user_id", "chat_room_id")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "chat_messages", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("chat_room_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Constrained().CascadeOnDelete()
		t.Text("body")
		t.String("client_id").Length(36)
		t.Timestamps()
		t.Unique("chat_room_id", "user_id", "client_id")
		t.Index("chat_room_id", "id")
	}); err != nil {
		return err
	}
	// Read plain rows: the TeamMembership model has columns that later migrations add.
	type membership struct{ TeamID, UserID int64 }
	memberships, err := db.Table("team_memberships").Select("team_id", "user_id").OrderBy("id").Get[membership](ctx)
	if err != nil {
		return err
	}
	for _, member := range memberships {
		if err := actions.JoinGeneralChannel(ctx, member.TeamID, member.UserID); err != nil {
			return err
		}
	}
	return nil
}
