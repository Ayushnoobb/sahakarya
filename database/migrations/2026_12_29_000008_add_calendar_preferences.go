package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addCalendarPreferences(ctx context.Context) error {
	if err := schema.Alter(ctx, "organizations", func(t *schema.Blueprint) {
		t.String("calendar_mode").Length(2).Default("AD")
	}); err != nil {
		return err
	}
	return schema.Alter(ctx, "teams", func(t *schema.Blueprint) {
		t.String("calendar_mode").Length(2).Default("")
	})
}
