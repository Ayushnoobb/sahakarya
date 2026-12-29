package migrations

import (
	"context"

	"go.laravel.com/db"
)

func addMemberSupervisors(ctx context.Context) error {
	_, err := db.Exec(ctx, `alter table organization_members
		add column supervisor_id bigint references organization_members(id) on delete set null`)
	return err
}
