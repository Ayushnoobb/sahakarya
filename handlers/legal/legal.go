package legal

import (
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	return inertia.Render("Public/Legal", inertia.Props{"document": r.PathValue("document")})
}
