package currentteams

import (
	"app/models"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type CurrentTeam struct {
	TeamID int64 `json:"team_id"`
}

func (f *CurrentTeam) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.TeamID, rule.Required, rule.Min(1)))
}
func Update(r *web.Request) *web.Response {
	input, err := r.Validate[CurrentTeam]()
	if err != nil {
		return web.Fail(err)
	}
	membership, err := model.Query[models.TeamMembership]().WhereEq("team_id", input.TeamID).WhereEq("user_id", models.CurrentUser(r).ID).First(r)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", membership.TeamID)
	return web.RedirectRoute("dashboard")
}
