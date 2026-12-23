package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func createTeamsTables(ctx context.Context) error {
	if err := schema.Create(ctx, "teams", func(t *schema.Blueprint) {
		t.ID()
		t.String("name")
		t.String("code").Unique()
		t.ForeignID("owner_id").References("users").CascadeOnDelete()
		t.Timestamps()
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "team_memberships", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Constrained().CascadeOnDelete()
		t.Timestamps()
		t.Unique("team_id", "user_id")
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "team_invitations", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.String("email")
		t.String("token_hash").Unique()
		t.Timestamp("expires_at")
		t.Timestamp("accepted_at").Nullable()
		t.Timestamps()
		t.Unique("team_id", "email")
	})
}
