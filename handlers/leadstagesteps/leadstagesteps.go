// Package leadstagesteps manages the steps of a stage: the columns of its board.
package leadstagesteps

import (
	"app/actions"
	"app/handlers/leadstages"
	"app/models"
	"context"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type StepInput struct {
	Name  string `json:"name"`
	Color string `json:"color"`
}

func (f *StepInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Color, rule.In("#64748B", "#6366F1", "#A855F7", "#22C55E", "#F59E0B", "#EF4444", "#06B6D4", "#EC4899")),
	)
}

func Store(r *web.Request) *web.Response {
	stage, err := leadstages.MemberStage(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[StepInput]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Color == "" {
		input.Color = "#6366F1"
	}
	last, err := model.Query[models.LeadStep]().WhereEq("lead_stage_id", stage.ID).OrderByDesc("position").First(r)
	if err != nil && !db.IsNotFound(err) {
		return web.Fail(err)
	}
	if err := model.Create(r, &models.LeadStep{LeadStageID: stage.ID, Name: input.Name, Color: input.Color, Position: last.Position + 1}); err != nil {
		return web.Fail(err)
	}
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	step, err := memberStep(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[StepInput]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Color == "" {
		input.Color = step.Color
	}
	if err := model.Update(r, step, db.Values{"name": input.Name, "color": input.Color}); err != nil {
		return web.Fail(err)
	}
	return web.Back()
}

// Destroy moves the step's leads to the first step left in the stage.
func Destroy(r *web.Request) *web.Response {
	step, err := memberStep(r)
	if err != nil {
		return web.Fail(err)
	}
	landing, err := actions.FirstLeadStep(r, step.LeadStageID, step.ID)
	if db.IsNotFound(err) {
		return web.Invalid("step", "A stage needs at least one step.")
	}
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := model.Query[models.Lead]().WhereEq("lead_step_id", step.ID).Update(ctx, db.Values{"lead_step_id": landing.ID}); err != nil {
			return err
		}
		return model.Delete(ctx, step)
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Step deleted. Its leads moved to "+landing.Name+".")
	return web.Back()
}

func memberStep(r *web.Request) (*models.LeadStep, error) {
	stage, err := leadstages.MemberStage(r)
	if err != nil {
		return nil, err
	}
	step, err := model.FromRoute[models.LeadStep](r, "step")
	if err != nil {
		return nil, err
	}
	if step.LeadStageID != stage.ID {
		return nil, &db.NotFoundError{Table: "lead_steps"}
	}
	return &step, nil
}
