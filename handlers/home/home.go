package home

import (
	"go.laravel.com/head"
	"go.laravel.com/head/jsonld"
	"go.laravel.com/inertia"
	"go.laravel.com/urls"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	site := urls.To(r, "/")
	head.Merge(r, head.Head{Schemas: []head.Schema{
		jsonld.WebSite{Name: "Sahakarya", URL: site},
		jsonld.Organization{Name: "Sahakarya", URL: site, Logo: urls.To(r, "/brand-logo.png")},
		jsonld.Thing{
			"@type": "SoftwareApplication", "name": "Sahakarya", "url": site,
			"applicationCategory": "BusinessApplication", "operatingSystem": "Web",
			"description": "One workspace for project boards, team chat and an HR desk for attendance, leave and payroll.",
		},
	}})
	return inertia.Render("Public/Home")
}
