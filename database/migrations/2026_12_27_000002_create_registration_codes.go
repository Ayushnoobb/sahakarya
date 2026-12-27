package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createRegistrationCodes(ctx context.Context) error {
	return schema.Create(ctx, "registration_codes", func(t *schema.Blueprint) {
		t.ID()
		t.String("email").Unique()
		t.String("code_hash")
		t.Timestamp("expires_at")
		t.Timestamp("sent_at").Nullable()
		t.Integer("attempts")
		t.Timestamps()
	})
}
