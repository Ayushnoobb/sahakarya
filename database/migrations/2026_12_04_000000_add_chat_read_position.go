package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addChatReadPosition(ctx context.Context) error {
	return schema.Alter(ctx, "chat_participants", func(t *schema.Blueprint) { t.BigInteger("last_read_message_id").Default(0) })
}
