package actions

import (
	"app/models"
	"context"
	"slices"

	"go.laravel.com/db"
	"go.laravel.com/model"
)

type leadStepDefault struct{ name, color string }

var defaultLeadStages = []struct {
	name  string
	steps []leadStepDefault
}{
	{"Lead", []leadStepDefault{{"New", "#64748B"}, {"Contacted", "#6366F1"}, {"Qualified", "#A855F7"}}},
	{"Opportunity", []leadStepDefault{{"Proposal", "#F59E0B"}, {"Negotiation", "#06B6D4"}, {"Won", "#22C55E"}, {"Lost", "#EF4444"}}},
	{"Customer", []leadStepDefault{{"Onboarding", "#6366F1"}, {"Active", "#22C55E"}}},
}

// LeadStages returns a team's stages and their steps in order, giving a team that has none a starting set it can change.
func LeadStages(ctx context.Context, teamID int64) ([]models.LeadStage, error) {
	stages, err := leadStages(ctx, teamID)
	if err != nil || len(stages) > 0 {
		return stages, err
	}
	err = db.Transaction(ctx, func(ctx context.Context) error {
		if _, err := model.Query[models.Team]().WhereEq("id", teamID).LockForUpdate().First(ctx); err != nil {
			return err
		}
		if exists, err := model.Query[models.LeadStage]().WhereEq("team_id", teamID).Exists(ctx); err != nil || exists {
			return err
		}
		for i, item := range defaultLeadStages {
			stage := models.LeadStage{TeamID: teamID, Name: item.name, Position: int64(i)}
			if err := model.Create(ctx, &stage); err != nil {
				return err
			}
			for j, step := range item.steps {
				if err := model.Create(ctx, &models.LeadStep{LeadStageID: stage.ID, Name: step.name, Color: step.color, Position: int64(j)}); err != nil {
					return err
				}
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return leadStages(ctx, teamID)
}

func leadStages(ctx context.Context, teamID int64) ([]models.LeadStage, error) {
	stages, err := model.Query[models.LeadStage]().WhereEq("team_id", teamID).With("steps").OrderBy("position").OrderBy("id").Get(ctx)
	if err != nil {
		return nil, err
	}
	for i := range stages {
		slices.SortFunc(stages[i].Steps, func(a, b models.LeadStep) int {
			if a.Position != b.Position {
				return int(a.Position - b.Position)
			}
			return int(a.ID - b.ID)
		})
	}
	return stages, nil
}

// LeadStepIn finds a step of one of the team's stages, with the name of where it sits ("Opportunity · Proposal").
func LeadStepIn(ctx context.Context, teamID, stepID int64) (models.LeadStep, string, error) {
	step, err := model.Find[models.LeadStep](ctx, stepID)
	if err != nil {
		return step, "", err
	}
	stage, err := model.Query[models.LeadStage]().WhereEq("id", step.LeadStageID).WhereEq("team_id", teamID).First(ctx)
	if err != nil {
		return step, "", err
	}
	return step, stage.Name + " · " + step.Name, nil
}

// FirstLeadStep is where a record lands when it enters a stage.
func FirstLeadStep(ctx context.Context, stageID int64, except ...int64) (models.LeadStep, error) {
	query := model.Query[models.LeadStep]().WhereEq("lead_stage_id", stageID)
	if len(except) > 0 {
		query = query.WhereNotIn("id", except)
	}
	return query.OrderBy("position").OrderBy("id").First(ctx)
}

func RecordLeadActivity(ctx context.Context, leadID, userID int64, kind, detail string) error {
	return model.Create(ctx, &models.LeadActivity{LeadID: leadID, UserID: &userID, Kind: kind, Detail: detail})
}

func LeadFields(ctx context.Context, teamID int64) ([]models.LeadField, error) {
	return model.Query[models.LeadField]().WhereEq("team_id", teamID).OrderBy("position").OrderBy("id").Get(ctx)
}
