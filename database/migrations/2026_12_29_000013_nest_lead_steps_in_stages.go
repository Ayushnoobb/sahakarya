package migrations

import (
	"context"

	"go.laravel.com/db"
)

// A stage (Lead, Opportunity, Customer…) now owns the board, and its steps are the columns.
// What used to be a team's stages become the steps of a first stage called "Lead".
func nestLeadStepsInStages(ctx context.Context) error {
	for _, statement := range []string{
		`drop table lead_step_completions`,
		`delete from lead_steps`,
		`alter table lead_steps add column color varchar(7) not null default '#6366F1'`,
		`alter table lead_steps add column old_stage_id bigint`,
		`insert into lead_stages (team_id, name, position, created_at, updated_at)
			select distinct team_id, '__lead__', 0, now(), now() from lead_stages`,
		`insert into lead_steps (lead_stage_id, name, color, position, old_stage_id, created_at, updated_at)
			select fresh.id, old.name, old.color, old.position, old.id, now(), now()
			from lead_stages old join lead_stages fresh on fresh.team_id = old.team_id and fresh.name = '__lead__'
			where old.name <> '__lead__'`,
		`alter table leads add column lead_step_id bigint references lead_steps (id)`,
		`update leads set lead_step_id = lead_steps.id from lead_steps where lead_steps.old_stage_id = leads.lead_stage_id`,
		`alter table leads alter column lead_step_id set not null`,
		`alter table leads drop column lead_stage_id`,
		`delete from lead_stages where name <> '__lead__'`,
		`update lead_stages set name = 'Lead' where name = '__lead__'`,
		`alter table lead_steps drop column old_stage_id`,
		`alter table lead_stages drop column color, drop column kind`,
		`create index leads_team_id_lead_step_id_index on leads (team_id, lead_step_id)`,
	} {
		if _, err := db.Exec(ctx, statement); err != nil {
			return err
		}
	}
	return nil
}
