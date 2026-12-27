package profiles

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type ProfileUpdate struct {
	Name string `json:"name"`
}

func (f *ProfileUpdate) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(255)))
}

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

func Update(r *web.Request) *web.Response {
	input, err := r.Validate[ProfileUpdate]()
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Update(r, models.CurrentUser(r), db.Values{"name": input.Name}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Profile updated.")
	return web.RedirectRoute("profile.show")
}
