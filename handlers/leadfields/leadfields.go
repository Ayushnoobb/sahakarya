package leadfields

import (
	"app/actions"
	"app/handlers/leads"
	"app/handlers/projects"
	"app/models"
	"context"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

const maxFields = 60

type FieldInput struct {
	Name      string   `json:"name"`
	Kind      string   `json:"kind"`
	Options   []string `json:"options"`
	Creatable bool     `json:"creatable"`
	Required  bool     `json:"required"`
}

func (f *FieldInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(80)),
		rule.Field(&f.Kind, rule.Required, rule.In(models.LeadFieldKinds...)),
		rule.Field(&f.Options, rule.Max(leads.MaxFieldOptions), rule.Each(rule.Max(80))),
	)
}

func Index(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	fields, err := actions.LeadFields(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("LeadFields/Index", inertia.Props{"team": team, "fields": fields})
}

func Store(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[FieldInput]()
	if err != nil {
		return web.Fail(err)
	}
	field := models.LeadField{TeamID: team.ID, Name: strings.TrimSpace(input.Name), Kind: input.Kind}
	if invalid := input.fill(&field); invalid != nil {
		return invalid
	}
	count, err := model.Query[models.LeadField]().WhereEq("team_id", team.ID).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	if count >= maxFields {
		return web.Invalid("name", "A workspace can have up to 60 fields. Delete one you no longer use.")
	}
	field.Position = int64(count)
	if err := model.Create(r, &field); err != nil {
		return taken(err)
	}
	inertia.Flash(r, "status", "Field added.")
	return web.Back()
}

// Update leaves the kind alone: what leads already hold was checked against it.
func Update(r *web.Request) *web.Response {
	field, err := memberField(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[FieldInput]()
	if err != nil {
		return web.Fail(err)
	}
	field.Name = strings.TrimSpace(input.Name)
	if invalid := input.fill(field); invalid != nil {
		return invalid
	}
	if err := model.Save(r, field); err != nil {
		return taken(err)
	}
	inertia.Flash(r, "status", "Field saved.")
	return web.Back()
}

// Destroy also drops what each lead held for the field, so a later field can never show a stranger's values.
func Destroy(r *web.Request) *web.Response {
	field, err := memberField(r)
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := db.Exec(ctx, `update leads set fields = fields - ? where team_id = ? and jsonb_typeof(fields) = 'object'`, field.Key(), field.TeamID); err != nil {
			return err
		}
		return model.Delete(ctx, field)
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Field deleted.")
	return web.Back()
}

func (f FieldInput) fill(field *models.LeadField) *web.Response {
	field.Required = f.Required
	field.Creatable, field.Options = false, db.NewJSON([]string{})
	if !field.HasChoices() {
		return nil
	}
	options := leads.Choices(f.Options)
	if len(options) == 0 && !f.Creatable {
		return web.Invalid("options", "Add at least one option, or let people add their own.")
	}
	field.Creatable, field.Options = f.Creatable, db.NewJSON(options)
	return nil
}

func taken(err error) *web.Response {
	if db.IsUniqueViolation(err) {
		return web.Invalid("name", "There is already a field with that name.")
	}
	return web.Fail(err)
}

func memberField(r *web.Request) (*models.LeadField, error) {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return nil, err
	}
	field, err := model.FromRoute[models.LeadField](r, "field")
	if err != nil {
		return nil, err
	}
	if field.TeamID != team.ID {
		return nil, &db.NotFoundError{Table: "lead_fields"}
	}
	return &field, nil
}
