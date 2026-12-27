package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createHRTables(ctx context.Context) error {
	if err := schema.Alter(ctx, "organizations", func(t *schema.Blueprint) {
		t.Boolean("hr_enabled").Default(false)
	}); err != nil {
		return err
	}

	tables := []struct {
		name    string
		columns func(*schema.Blueprint)
	}{
		{"organization_members", func(t *schema.Blueprint) {
			t.ForeignID("user_id").Constrained().CascadeOnDelete()
			t.String("role")
			t.String("job_title")
			t.Boolean("active").Default(true)
			t.Unique("organization_id", "user_id")
			t.Index("user_id")
		}},
		{"organization_invitations", func(t *schema.Blueprint) {
			t.String("email")
			t.String("role")
			t.String("job_title")
			t.String("token_hash").Unique()
			t.Timestamp("expires_at")
			t.Timestamp("accepted_at").Nullable()
			t.Unique("organization_id", "email")
		}},
		{"hr_shifts", func(t *schema.Blueprint) {
			t.String("name")
			t.String("starts_at").Length(5)
			t.String("ends_at").Length(5)
			t.Unique("organization_id", "name")
		}},
		{"hr_roster_entries", func(t *schema.Blueprint) {
			t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
			t.ForeignID("shift_id").References("hr_shifts").CascadeOnDelete()
			t.String("work_date").Length(10)
			t.Boolean("published").Default(false)
			t.Unique("organization_id", "member_id", "work_date")
		}},
		{"hr_attendance_entries", func(t *schema.Blueprint) {
			t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
			t.Timestamp("clocked_in_at")
			t.Timestamp("clocked_out_at").Nullable()
			t.Index("organization_id", "member_id", "clocked_in_at")
		}},
		{"hr_attendance_corrections", func(t *schema.Blueprint) {
			t.ForeignID("entry_id").References("hr_attendance_entries").CascadeOnDelete()
			t.ForeignID("corrected_by").Nullable().References("users").NullOnDelete()
			t.Timestamp("previous_clock_in")
			t.Timestamp("previous_clock_out").Nullable()
			t.Timestamp("corrected_clock_in")
			t.Timestamp("corrected_clock_out")
			t.String("reason")
		}},
		{"hr_leave_policies", func(t *schema.Blueprint) {
			t.String("name")
			t.Integer("year")
			t.Integer("allowance")
			t.Integer("carryover_limit")
			t.Unique("organization_id", "name", "year")
		}},
		{"hr_leave_requests", func(t *schema.Blueprint) {
			t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
			t.ForeignID("policy_id").References("hr_leave_policies").CascadeOnDelete()
			t.String("starts_on").Length(10)
			t.String("ends_on").Length(10)
			t.Integer("days")
			t.String("status")
			t.ForeignID("reviewed_by").Nullable().References("users").NullOnDelete()
			t.Index("organization_id", "member_id", "starts_on")
		}},
		{"hr_documents", func(t *schema.Blueprint) {
			t.ForeignID("member_id").References("organization_members").CascadeOnDelete()
			t.String("kind")
			t.String("title")
			t.String("period").Length(7)
			t.String("path")
			t.Boolean("published").Default(false)
			t.Index("organization_id", "member_id", "kind")
		}},
	}

	for _, table := range tables {
		if err := schema.Create(ctx, table.name, func(t *schema.Blueprint) {
			t.ID()
			t.ForeignID("organization_id").Constrained().CascadeOnDelete()
			table.columns(t)
			t.Timestamps()
		}); err != nil {
			return err
		}
	}
	return nil
}
