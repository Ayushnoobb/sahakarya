package invitationacceptances

import (
	"app/actions"
	"app/models"
	"go.laravel.com/web"
)

func Store(r *web.Request) *web.Response {
	team, err := actions.AcceptInvitation(r, models.CurrentUser(r), r.PathValue("token"))
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Forget("pending_invitation")
	r.Session().Put("current_team_id", team.ID)
	return web.RedirectRoute("dashboard")
}
