package leadstageorder

import (
	"app/handlers/projects"
	"app/models"
	"context"
	"slices"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Order struct {
	IDs []int64 `json:"ids"`
}

func (f *Order) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.IDs, rule.Required, rule.Max(100)))
}

func Update(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[Order]()
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		stages, err := model.Query[models.LeadStage]().WhereEq("team_id", team.ID).LockForUpdate().Get(ctx)
		if err != nil {
			return err
		}
		current := make([]int64, 0, len(stages))
		for _, stage := range stages {
			current = append(current, stage.ID)
		}
		wanted := slices.Clone(input.IDs)
		slices.Sort(current)
		slices.Sort(wanted)
		if !slices.Equal(current, wanted) {
			return &db.NotFoundError{Table: "lead_stages"}
		}
		for position, id := range input.IDs {
			if _, err := model.Query[models.LeadStage]().WhereEq("id", id).Update(ctx, db.Values{"position": position}); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.Back()
}
