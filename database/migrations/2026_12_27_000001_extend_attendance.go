package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func extendAttendance(ctx context.Context) error {
	if err := schema.Alter(ctx, "organizations", func(t *schema.Blueprint) {
		t.Boolean("restrict_attendance_ip").Default(false)
		t.JSON("attendance_networks").Nullable()
	}); err != nil {
		return err
	}
	if err := schema.Alter(ctx, "hr_attendance_entries", func(t *schema.Blueprint) {
		t.Integer("revision").Default(0)
	}); err != nil {
		return err
	}
	if err := schema.Create(ctx, "hr_attendance_breaks", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("entry_id").References("hr_attendance_entries").CascadeOnDelete()
		t.Timestamp("started_at")
		t.Timestamp("ended_at").Nullable()
		t.Index("entry_id", "started_at")
		t.Timestamps()
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "hr_attendance_adjustments", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("organization_id").Constrained().CascadeOnDelete()
		t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
		t.ForeignID("entry_id").Nullable().References("hr_attendance_entries").CascadeOnDelete()
		t.Integer("entry_revision")
		t.Timestamp("proposed_in")
		t.Timestamp("proposed_out")
		t.Boolean("replace_breaks")
		t.JSON("proposed_breaks").Nullable()
		t.JSON("previous_breaks").Nullable()
		t.String("reason")
		t.String("status")
		t.ForeignID("reviewed_by").Nullable().References("users").NullOnDelete()
		t.Timestamp("reviewed_at").Nullable()
		t.Index("organization_id", "member_id", "status")
		t.Timestamps()
	})
}
