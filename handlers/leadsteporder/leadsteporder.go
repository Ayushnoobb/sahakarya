package leadsteporder

import (
	"app/handlers/leadstages"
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
	stage, err := leadstages.MemberStage(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[Order]()
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		steps, err := model.Query[models.LeadStep]().WhereEq("lead_stage_id", stage.ID).LockForUpdate().Get(ctx)
		if err != nil {
			return err
		}
		current := make([]int64, 0, len(steps))
		for _, step := range steps {
			current = append(current, step.ID)
		}
		wanted := slices.Clone(input.IDs)
		slices.Sort(current)
		slices.Sort(wanted)
		if !slices.Equal(current, wanted) {
			return &db.NotFoundError{Table: "lead_steps"}
		}
		for position, id := range input.IDs {
			if _, err := model.Query[models.LeadStep]().WhereEq("id", id).Update(ctx, db.Values{"position": position}); err != nil {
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
