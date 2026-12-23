package migrations

import (
	"context"
	"go.laravel.com/schema"
)

func addProjectOrder(ctx context.Context) error {
	for _, name := range []string{"tasks", "categories"} {
		if err := schema.Alter(ctx, name, func(t *schema.Blueprint) { t.BigInteger("position").Default(2147483647) }); err != nil {
			return err
		}
	}
	return nil
}
