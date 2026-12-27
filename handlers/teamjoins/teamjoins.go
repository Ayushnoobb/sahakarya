package teamjoins

import (
	"app/actions"
	"app/models"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

const PendingCode = "pending_team_code"

func Show(r *web.Request) *web.Response {
	team, err := actions.FindTeamByCode(r, r.PathValue("code"))
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if user == nil {
		r.Session().Put(PendingCode, team.Code)
		return web.RedirectRoute("login")
	}
	if _, err := actions.JoinTeam(r, user.ID, team.Code); err != nil {
		return web.Fail(err)
	}
	r.Session().Forget(PendingCode)
	r.Session().Put("current_team_id", team.ID)
	inertia.Flash(r, "status", "You’re now part of "+team.Name+".")
	return web.RedirectRoute("dashboard")
}
