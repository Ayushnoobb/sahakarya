package emailpreferences

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

type Preferences struct {
	Digests bool `json:"digests"`
}

func Update(r *web.Request) *web.Response {
	input, err := r.Bind[Preferences]()
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Update(r, models.CurrentUser(r), db.Values{"digest_emails": input.Digests}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Email preferences saved.")
	return web.RedirectRoute("profile.show")
}
