package migrations

import (
	"context"

	"go.laravel.com/db"
)

// Owners run HR but were not on the employee list, so they could not punch in themselves.
func enrolOrganizationOwners(ctx context.Context) error {
	_, err := db.Exec(ctx, `insert into organization_members (organization_id, user_id, role, job_title, active, created_at, updated_at)
		select organizations.id, organizations.owner_id, 'hr_admin', '', true, now(), now()
		from organizations
		where organizations.hr_enabled
		and not exists (
			select 1 from organization_members
			where organization_members.organization_id = organizations.id
			and organization_members.user_id = organizations.owner_id
		)`)
	return err
}
