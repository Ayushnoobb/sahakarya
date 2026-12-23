package profiles

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	teamID, _ := r.Session().Value[int64]("current_team_id")
	membership, err := model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).WhereEq("team_id", teamID).First(r)
	if db.IsNotFound(err) {
		membership, err = model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).OrderBy("id").First(r)
	}
	if err != nil && !db.IsNotFound(err) {
		return web.Fail(err)
	}
	props := inertia.Props{}
	if err == nil {
		props["teamId"] = membership.TeamID
	}
	return inertia.Render("Profile/Show", props)
}
