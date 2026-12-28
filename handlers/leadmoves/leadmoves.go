// Package leadmoves moves a lead to another step, or into another stage.
package leadmoves

import (
	"app/actions"
	"app/handlers/leads"
	"app/models"
	"context"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

// Move names a step, or a stage whose first step the lead should enter.
type Move struct {
	StepID  int64 `json:"lead_step_id"`
	StageID int64 `json:"lead_stage_id"`
	teamID  int64
}

func (f *Move) Rules() validation.Rules {
	if f.StepID != 0 {
		return validation.For(f)
	}
	return validation.For(f, rule.Field(&f.StageID, rule.Required, model.Exists[models.LeadStage]().Where("team_id", f.teamID)))
}

func Update(r *web.Request) *web.Response {
	team, lead, err := leads.MemberLead(r)
	if err != nil {
		return web.Fail(err)
	}
	input := Move{teamID: team.ID}
	if err := r.ValidateInto(&input); err != nil {
		return web.Fail(err)
	}
	if input.StepID == 0 {
		first, err := actions.FirstLeadStep(r, input.StageID)
		if err != nil {
			return web.Fail(err)
		}
		input.StepID = first.ID
	}
	step, place, err := actions.LeadStepIn(r, team.ID, input.StepID)
	if err != nil {
		return web.Fail(err)
	}
	if lead.LeadStepID == step.ID {
		return web.Back()
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, lead, db.Values{"lead_step_id": step.ID}); err != nil {
			return err
		}
		return actions.RecordLeadActivity(ctx, lead.ID, models.CurrentUser(r).ID, "moved", "moved this to "+place)
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.Back()
}
