package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"
)

func addWorkspaceMode(ctx context.Context) error {
	if err := schema.Alter(ctx, "users", func(t *schema.Blueprint) {
		t.String("workspace_mode").Length(20).Default("individual")
	}); err != nil {
		return err
	}
	// The mode used to live in the session only; organization owners are the accounts that chose it.
	_, err := db.Exec(ctx, "update users set workspace_mode = 'organization' where id in (select owner_id from organizations)")
	return err
}
