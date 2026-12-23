package teams

import (
	"app/actions"
	"app/models"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewTeam struct {
	Name string `json:"name"`
}

func (f *NewTeam) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(100)))
}

func Create(r *web.Request) *web.Response { return inertia.Render("Teams/Create", inertia.Props{}) }
func Store(r *web.Request) *web.Response {
	input, err := r.Validate[NewTeam]()
	if err != nil {
		return web.Fail(err)
	}
	team, err := actions.CreateTeam(r, models.CurrentUser(r).ID, input.Name)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return web.RedirectRoute("dashboard")
}
