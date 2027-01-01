package leads

import (
	"app/actions"
	"app/handlers/projects"
	"app/models"
	"context"
	"log/slog"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type LeadInput struct {
	StepID        int64              `json:"lead_step_id"`
	OwnerID       *int64             `json:"owner_id"`
	Name          string             `json:"name"`
	Company       string             `json:"company"`
	Email         string             `json:"email"`
	Phone         string             `json:"phone"`
	Source        string             `json:"source"`
	Value         int64              `json:"value"`
	Priority      string             `json:"priority"`
	ExpectedClose *date.Date         `json:"expected_close"`
	NextFollowUp  *date.Date         `json:"next_follow_up"`
	Notes         string             `json:"notes"`
	Fields        map[string]*string `json:"fields"`
	teamID        int64
}

func (f *LeadInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StepID, rule.Required),
		rule.Field(&f.OwnerID, rule.Exists("team_memberships", "user_id").Where("team_id", f.teamID)),
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Company, rule.Max(120)),
		rule.Field(&f.Email, rule.Email, rule.Max(255)),
		rule.Field(&f.Phone, rule.Max(40)),
		rule.Field(&f.Source, rule.Max(60)),
		rule.Field(&f.Value, rule.Min(0), rule.Max(1_000_000_000_000)),
		rule.Field(&f.Priority, rule.Required, rule.In("low", "medium", "high")),
		rule.Field(&f.Notes, rule.Max(4000)),
	)
}

// Index opens the first stage: every stage has a page of its own.
func Index(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	stages, err := actions.LeadStages(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("lead-stages.show", "team", team.ID, "stage", stages[0].ID)
}

func Show(r *web.Request) *web.Response {
	team, lead, err := MemberLead(r)
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Load(r, lead, "owner", "documents.user"); err != nil {
		return web.Fail(err)
	}
	stages, err := actions.LeadStages(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	activities, err := model.Query[models.LeadActivity]().WhereEq("lead_id", lead.ID).With("user").OrderByDesc("id").Limit(200).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	members, err := TeamMembers(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	fields, err := actions.LeadFields(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Leads/Show", inertia.Props{
		"team": team, "lead": lead, "stages": stages, "activities": activities, "members": members, "fields": fields,
	})
}

func Store(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input := LeadInput{teamID: team.ID}
	if err := r.ValidateInto(&input); err != nil {
		return web.Fail(err)
	}
	step, _, err := actions.LeadStepIn(r, team.ID, input.StepID)
	if err != nil {
		return unknownStep(err)
	}
	fields, err := actions.LeadFields(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	values, invalid := customValues(fields, input.Fields)
	if invalid != nil {
		return invalid
	}
	user := models.CurrentUser(r)
	lead := models.Lead{TeamID: team.ID, CreatedBy: &user.ID, Fields: db.NewJSON(values)}
	input.fill(&lead)
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &lead); err != nil {
			return err
		}
		if err := rememberChoices(ctx, fields, values); err != nil {
			return err
		}
		return actions.RecordLeadActivity(ctx, lead.ID, user.ID, "created", "added this lead")
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Lead added.")
	return web.RedirectRoute("lead-stages.show", "team", team.ID, "stage", step.LeadStageID)
}

func Update(r *web.Request) *web.Response {
	team, lead, err := MemberLead(r)
	if err != nil {
		return web.Fail(err)
	}
	input := LeadInput{teamID: team.ID}
	if err := r.ValidateInto(&input); err != nil {
		return web.Fail(err)
	}
	_, place, err := actions.LeadStepIn(r, team.ID, input.StepID)
	if err != nil {
		return unknownStep(err)
	}
	fields, err := actions.LeadFields(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	values, invalid := customValues(fields, input.Fields)
	if invalid != nil {
		return invalid
	}
	user := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		moved := lead.LeadStepID != input.StepID
		input.fill(lead)
		lead.Fields = db.NewJSON(values)
		if err := model.Save(ctx, lead); err != nil {
			return err
		}
		if err := rememberChoices(ctx, fields, values); err != nil {
			return err
		}
		if moved {
			return actions.RecordLeadActivity(ctx, lead.ID, user.ID, "moved", "moved this to "+place)
		}
		return actions.RecordLeadActivity(ctx, lead.ID, user.ID, "updated", "updated the details")
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Lead updated.")
	return web.RedirectRoute("leads.show", "team", team.ID, "lead", lead.ID)
}

func Destroy(r *web.Request) *web.Response {
	team, lead, err := MemberLead(r)
	if err != nil {
		return web.Fail(err)
	}
	documents, err := model.Query[models.LeadDocument]().WhereEq("lead_id", lead.ID).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	step, err := model.Find[models.LeadStep](r, lead.LeadStepID)
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, lead); err != nil {
		return web.Fail(err)
	}
	for _, document := range documents {
		if err := storage.Use("local").Delete(context.WithoutCancel(r), document.Path); err != nil {
			slog.WarnContext(r, "Could not remove a deleted lead's document", "document_id", document.ID, "error", err)
		}
	}
	inertia.Flash(r, "status", "Lead deleted.")
	return web.RedirectRoute("lead-stages.show", "team", team.ID, "stage", step.LeadStageID)
}

func (f LeadInput) fill(lead *models.Lead) {
	if f.OwnerID != nil && *f.OwnerID == 0 {
		f.OwnerID = nil
	}
	lead.LeadStepID, lead.OwnerID, lead.Name, lead.Company = f.StepID, f.OwnerID, f.Name, f.Company
	lead.Email, lead.Phone, lead.Source, lead.Value, lead.Priority = f.Email, f.Phone, f.Source, f.Value, f.Priority
	lead.ExpectedClose, lead.NextFollowUp, lead.Notes = f.ExpectedClose, f.NextFollowUp, f.Notes
}

func unknownStep(err error) *web.Response {
	if db.IsNotFound(err) {
		return web.Invalid("lead_step_id", "Choose a step from this workspace.")
	}
	return web.Fail(err)
}

// MemberLead resolves the lead in the route for a member of its team.
func MemberLead(r *web.Request) (*models.Team, *models.Lead, error) {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return nil, nil, err
	}
	lead, err := model.FromRoute[models.Lead](r, "lead")
	if err != nil {
		return nil, nil, err
	}
	if lead.TeamID != team.ID {
		return nil, nil, &db.NotFoundError{Table: "leads"}
	}
	return team, &lead, nil
}

// TeamMembers lists who can own a lead.
func TeamMembers(r *web.Request, teamID int64) ([]map[string]any, error) {
	memberships, err := model.Query[models.TeamMembership]().WhereEq("team_id", teamID).With("user").OrderBy("id").Get(r)
	if err != nil {
		return nil, err
	}
	members := make([]map[string]any, 0, len(memberships))
	for _, membership := range memberships {
		members = append(members, map[string]any{"id": membership.UserID, "name": membership.User.Name})
	}
	return members, nil
}
