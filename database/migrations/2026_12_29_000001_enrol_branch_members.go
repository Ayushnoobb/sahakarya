package migrations

import (
	"context"

	"go.laravel.com/db"
)

// Branch members and HR employees used to be invited separately; they are one list now.
func enrolBranchMembers(ctx context.Context) error {
	_, err := db.Exec(ctx, `insert into organization_members (organization_id, user_id, role, job_title, active, created_at, updated_at)
		select distinct teams.organization_id, team_memberships.user_id, 'employee', '', true, now(), now()
		from team_memberships
		join teams on teams.id = team_memberships.team_id
		join organizations on organizations.id = teams.organization_id
		where team_memberships.user_id <> organizations.owner_id
		and not exists (
			select 1 from organization_members
			where organization_members.organization_id = teams.organization_id
			and organization_members.user_id = team_memberships.user_id
		)`)
	return err
}
