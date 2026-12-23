package welcome

import (
	"app/actions"
	laravel "go.laravel.com"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	props := inertia.Props{"laravelVersion": laravel.Version}
	if token, ok := r.Session().Value[string]("pending_invitation"); ok {
		invitation, err := actions.FindInvitation(r, token)
		if err != nil && !db.IsNotFound(err) {
			return web.Fail(err)
		}
		if err == nil && invitation.AcceptedAt == nil && invitation.ExpiresAt.After(date.Now(r)) {
			props["invitation"] = map[string]string{"email": invitation.Email, "teamName": invitation.Team.Name}
		} else {
			r.Session().Forget("pending_invitation")
		}
	}
	return inertia.Render("Welcome", props)
}
