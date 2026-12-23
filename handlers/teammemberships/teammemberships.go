package teammemberships

import (
	"app/actions"
	"app/models"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type JoinTeam struct {
	Code string `json:"code"`
}

func (f *JoinTeam) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Code, rule.Required, rule.Max(64)))
}
func Store(r *web.Request) *web.Response {
	input, err := r.Validate[JoinTeam]()
	if err != nil {
		return web.Fail(err)
	}
	team, err := actions.JoinTeam(r, models.CurrentUser(r).ID, input.Code)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return web.RedirectRoute("dashboard")
}
