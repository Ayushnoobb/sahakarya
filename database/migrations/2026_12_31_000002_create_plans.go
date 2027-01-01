package migrations

import (
	"context"

	"go.laravel.com/db"
)

// Every account that exists starts on a plan that includes everything, so adding plans takes nothing away.
func createPlans(ctx context.Context) error {
	for _, statement := range []string{
		`create table plans (
			id bigserial primary key,
			audience varchar(20) not null,
			name varchar(80) not null,
			description varchar(400) not null default '',
			currency varchar(3) not null default 'NPR',
			price_monthly bigint not null default 0,
			price_yearly bigint not null default 0,
			modules jsonb not null default '[]',
			highlights jsonb not null default '[]',
			max_members integer not null default 0,
			max_workspaces integer not null default 0,
			max_projects integer not null default 0,
			is_default boolean not null default false,
			is_active boolean not null default true,
			position integer not null default 0,
			created_at timestamptz not null default now(),
			updated_at timestamptz not null default now()
		)`,
		`create unique index plans_audience_name_unique on plans (audience, lower(name))`,
		`create unique index plans_one_default on plans (audience) where is_default`,
		`insert into plans (audience, name, description, modules, is_default) values
			('organization', 'Standard', 'Every module, with no limits.', '["chat","calendar","hr","payroll","leads","expenses"]', true),
			('individual', 'Standard', 'Every module, with no limits.', '["chat","calendar"]', true)`,
		`alter table organizations
			add column plan_id bigint references plans(id) on delete set null,
			add column plan_expires_at timestamptz,
			add column plan_note varchar(255) not null default '',
			add column suspended_at timestamptz,
			add column suspended_reason varchar(255) not null default ''`,
		`alter table users
			add column plan_id bigint references plans(id) on delete set null,
			add column plan_expires_at timestamptz,
			add column plan_note varchar(255) not null default '',
			add column suspended_at timestamptz,
			add column suspended_reason varchar(255) not null default ''`,
		`create table platform_events (
			id bigserial primary key,
			admin_id bigint references users(id) on delete set null,
			admin_name varchar(255) not null default '',
			action varchar(40) not null,
			subject varchar(255) not null default '',
			detail varchar(500) not null default '',
			created_at timestamptz not null default now(),
			updated_at timestamptz not null default now()
		)`,
	} {
		if _, err := db.Exec(ctx, statement); err != nil {
			return err
		}
	}
	return nil
}
