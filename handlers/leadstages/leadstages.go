package leadstages

import (
	"app/actions"
	"app/handlers/leads"
	"app/handlers/projects"
	"app/models"
	"context"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type StageInput struct {
	Name string `json:"name"`
}

func (f *StageInput) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(80)))
}

// StepSummary is how many leads sit in a step and what they are worth.
type StepSummary struct {
	Count int64 `json:"count"`
	Value int64 `json:"value"`
}

// Show is a stage's own page: its board, with one column for each of its steps.
func Show(r *web.Request) *web.Response {
	stage, err := MemberStage(r)
	if err != nil {
		return web.Fail(err)
	}
	stages, err := actions.LeadStages(r, stage.TeamID)
	if err != nil {
		return web.Fail(err)
	}
	team, err := model.Find[models.Team](r, stage.TeamID)
	if err != nil {
		return web.Fail(err)
	}
	steps := model.Query[models.LeadStep]().WhereEq("lead_stage_id", stage.ID).Select("id")
	board, err := model.Query[models.Lead]().WhereEq("team_id", team.ID).WhereIn("lead_step_id", steps).With("owner", "documents").OrderByDesc("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	everything, err := model.Query[models.Lead]().Select("id", "lead_step_id", "value").WhereEq("team_id", team.ID).Get[models.Lead](r)
	if err != nil {
		return web.Fail(err)
	}
	summary := map[int64]StepSummary{}
	for _, lead := range everything {
		step := summary[lead.LeadStepID]
		summary[lead.LeadStepID] = StepSummary{Count: step.Count + 1, Value: step.Value + lead.Value}
	}
	members, err := leads.TeamMembers(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	fields, err := actions.LeadFields(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("LeadStages/Show", inertia.Props{
		"team": team, "stage": stage, "stages": stages, "leads": board, "summary": summary, "members": members, "fields": fields,
	})
}

// Store gives the new stage a first step, so its board is never without a column.
func Store(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[StageInput]()
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		count, err := model.Query[models.LeadStage]().WhereEq("team_id", team.ID).Count(ctx)
		if err != nil {
			return err
		}
		stage := models.LeadStage{TeamID: team.ID, Name: input.Name, Position: int64(count)}
		if err := model.Create(ctx, &stage); err != nil {
			return err
		}
		return model.Create(ctx, &models.LeadStep{LeadStageID: stage.ID, Name: "New", Color: "#64748B"})
	})
	if db.IsUniqueViolation(err) {
		return web.Invalid("name", "There is already a stage with that name.")
	}
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Stage added.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	stage, err := MemberStage(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[StageInput]()
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Update(r, stage, db.Values{"name": input.Name}); err != nil {
		if db.IsUniqueViolation(err) {
			return web.Invalid("name", "There is already a stage with that name.")
		}
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Stage renamed.")
	return web.Back()
}

// Destroy moves the stage's leads to the first step of the first stage that remains, so no lead is lost with it.
func Destroy(r *web.Request) *web.Response {
	stage, err := MemberStage(r)
	if err != nil {
		return web.Fail(err)
	}
	fallback, err := model.Query[models.LeadStage]().WhereEq("team_id", stage.TeamID).Where("id", "!=", stage.ID).OrderBy("position").OrderBy("id").First(r)
	if db.IsNotFound(err) {
		return web.Invalid("stage", "Keep at least one stage.")
	}
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		landing, err := actions.FirstLeadStep(ctx, fallback.ID)
		if err != nil {
			return err
		}
		steps := model.Query[models.LeadStep]().WhereEq("lead_stage_id", stage.ID).Select("id")
		if _, err := model.Query[models.Lead]().WhereIn("lead_step_id", steps).Update(ctx, db.Values{"lead_step_id": landing.ID}); err != nil {
			return err
		}
		return model.Delete(ctx, stage)
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Stage deleted. Its leads moved to "+fallback.Name+".")
	return web.RedirectRoute("lead-stages.show", "team", stage.TeamID, "stage", fallback.ID)
}

// MemberStage resolves the stage in the route for a member of its team.
func MemberStage(r *web.Request) (*models.LeadStage, error) {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return nil, err
	}
	stage, err := model.FromRoute[models.LeadStage](r, "stage")
	if err != nil {
		return nil, err
	}
	if stage.TeamID != team.ID {
		return nil, &db.NotFoundError{Table: "lead_stages"}
	}
	return &stage, nil
}
