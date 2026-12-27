package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createOrganizations(ctx context.Context) error {
	if err := schema.Create(ctx, "organizations", func(t *schema.Blueprint) {
		t.ID()
		t.String("name").Length(100)
		t.ForeignID("owner_id").References("users").CascadeOnDelete()
		t.Index("owner_id")
		t.Timestamps()
	}); err != nil {
		return err
	}
	return schema.Alter(ctx, "teams", func(t *schema.Blueprint) {
		t.ForeignID("organization_id").Nullable().Constrained().CascadeOnDelete()
		t.Index("organization_id")
	})
}
