package migrations

import (
	"context"

	"go.laravel.com/db"
)

func createLeadFields(ctx context.Context) error {
	for _, statement := range []string{
		`create table lead_fields (
			id bigserial primary key,
			team_id bigint not null references teams(id) on delete cascade,
			name varchar(80) not null,
			kind varchar(20) not null,
			options jsonb not null default '[]',
			creatable boolean not null default false,
			required boolean not null default false,
			position integer not null default 0,
			created_at timestamptz not null default now(),
			updated_at timestamptz not null default now()
		)`,
		`create unique index lead_fields_team_name_unique on lead_fields (team_id, lower(name))`,
		`alter table leads add column fields jsonb not null default '{}'`,
	} {
		if _, err := db.Exec(ctx, statement); err != nil {
			return err
		}
	}
	return nil
}
