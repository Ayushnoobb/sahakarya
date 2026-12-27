package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addDigestEmails(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(t *schema.Blueprint) { t.Boolean("digest_emails").Default(true) })
}
