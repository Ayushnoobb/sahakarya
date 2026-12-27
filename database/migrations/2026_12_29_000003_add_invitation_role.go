package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addInvitationRole(ctx context.Context) error {
	return schema.Alter(ctx, "team_invitations", func(t *schema.Blueprint) {
		t.String("role").Default("member")
	})
}
