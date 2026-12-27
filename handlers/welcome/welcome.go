package welcome

import (
	"app/actions"
	"app/handlers/teamjoins"
	"app/models"
	laravel "go.laravel.com"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	props := inertia.Props{"laravelVersion": laravel.Version}
	if token, ok := r.Session().Value[string]("pending_invitation"); ok {
		invitation, open, err := actions.OpenInvitation(r, token)
		if err != nil {
			return web.Fail(err)
		}
		if open {
			registered, err := model.Query[models.User]().WhereEq("email", invitation.Email).Exists(r)
			if err != nil {
				return web.Fail(err)
			}
			props["invitation"] = inertia.Props{"email": invitation.Email, "teamName": invitation.Team.Name, "registered": registered}
		} else {
			r.Session().Forget("pending_invitation")
		}
	}
	if code, ok := r.Session().Value[string](teamjoins.PendingCode); ok {
		team, err := actions.FindTeamByCode(r, code)
		if err != nil && !db.IsNotFound(err) {
			return web.Fail(err)
		}
		if err == nil {
			props["joining"] = map[string]string{"teamName": team.Name}
		} else {
			r.Session().Forget(teamjoins.PendingCode)
		}
	}
	return inertia.Render("Welcome", props)
}
