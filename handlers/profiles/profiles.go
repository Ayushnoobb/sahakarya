package profiles

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type ProfileUpdate struct {
	Name string `json:"name"`
}

type PasswordUpdate struct {
	CurrentPassword string `json:"current_password"`
	Password        string `json:"password"`
}

func (f *PasswordUpdate) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CurrentPassword, rule.Required),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
	)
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

func UpdatePassword(r *web.Request) *web.Response {
	input, err := r.Validate[PasswordUpdate]()
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	if !hash.Check(input.CurrentPassword, user.Password) {
		return web.Invalid("current_password", "The current password is incorrect.")
	}
	password, err := hash.Make(r, input.Password)
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Update(r, user, db.Values{"password": password}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Password updated.")
	return web.RedirectRoute("profile.show")
}
