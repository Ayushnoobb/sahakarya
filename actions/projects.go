package actions

import (
	"context"

	"go.laravel.com/db"
)

type ProjectProgress struct {
	ProjectID int64 `json:"project_id"`
	Total     int64 `json:"total"`
	Completed int64 `json:"completed"`
}

func TeamProjectProgress(ctx context.Context, teamID int64) ([]ProjectProgress, error) {
	return db.Table("tasks as t").
		Join("projects as p", "p.id", "=", "t.project_id").
		WhereEq("p.team_id", teamID).
		Select("t.project_id").
		SelectRaw("count(*) as total").
		SelectRaw("count(*) filter (where t.status = 'completed') as completed").
		GroupBy("t.project_id").
		OrderBy("t.project_id").
		Get[ProjectProgress](ctx)
}
