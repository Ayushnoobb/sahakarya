package teams

import (
	"app/actions"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewTeam struct {
	Name           string `json:"name"`
	OrganizationID int64  `json:"organization_id"`
}

func (f *NewTeam) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(100)))
}

func Create(r *web.Request) *web.Response {
	params, err := r.Query[struct {
		OrganizationID int64 `json:"organization_id"`
	}]()
	if err != nil {
		return web.Fail(err)
	}
	organizations, err := model.Query[models.Organization]().WhereEq("owner_id", models.CurrentUser(r).ID).OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("Teams/Create", inertia.Props{
		"organizations":          organizations,
		"selectedOrganizationId": params.OrganizationID,
	})
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[NewTeam]()
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	var team models.Team
	if input.OrganizationID == 0 {
		team, err = actions.CreateTeam(r, userID, input.Name)
	} else {
		organization, lookupErr := model.Query[models.Organization]().WhereEq("id", input.OrganizationID).WhereEq("owner_id", userID).First(r)
		if db.IsNotFound(lookupErr) {
			return web.Abort(404)
		}
		if lookupErr != nil {
			return web.Fail(lookupErr)
		}
		team, err = actions.CreateOrganizationTeam(r, organization, input.Name)
	}
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return web.RedirectRoute("dashboard")
}
