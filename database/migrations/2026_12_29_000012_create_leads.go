package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createLeads(ctx context.Context) error {
	if err := schema.Create(ctx, "lead_stages", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.String("name").Length(80)
		t.String("color").Length(7).Default("#6366F1")
		t.String("kind").Length(10).Default("open")
		t.Integer("position").Default(0)
		t.Timestamps()
		t.Unique("team_id", "name")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "lead_steps", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("lead_stage_id").Constrained().CascadeOnDelete()
		t.String("name").Length(120)
		t.Integer("position").Default(0)
		t.Timestamps()
		t.Index("lead_stage_id", "position")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "leads", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.ForeignID("lead_stage_id").Constrained()
		t.ForeignID("owner_id").Nullable().References("users").NullOnDelete()
		t.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		t.String("name").Length(120)
		t.String("company").Length(120).Default("")
		t.String("email").Default("")
		t.String("phone").Length(40).Default("")
		t.String("source").Length(60).Default("")
		t.BigInteger("value").Default(0)
		t.String("priority").Length(10).Default("medium")
		t.Date("expected_close").Nullable()
		t.Date("next_follow_up").Nullable()
		t.Text("notes").Default("")
		t.Timestamps()
		t.Index("team_id", "lead_stage_id")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "lead_step_completions", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("lead_id").Constrained().CascadeOnDelete()
		t.ForeignID("lead_step_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		t.Timestamps()
		t.Unique("lead_id", "lead_step_id")
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "lead_documents", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("lead_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		t.String("name")
		t.String("path")
		t.BigInteger("size")
		t.Timestamps()
		t.Index("lead_id", "id")
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "lead_activities", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("lead_id").Constrained().CascadeOnDelete()
		t.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		t.String("kind").Length(40)
		t.Text("detail")
		t.Timestamps()
		t.Index("lead_id", "id")
	})
}
