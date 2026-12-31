package robots

import (
	"go.laravel.com/urls"
	"go.laravel.com/web"
)

// Show keeps crawlers out of the signed-in workspace and points them at the sitemap.
func Show(r *web.Request) *web.Response {
	return web.Text(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /dashboard
Disallow: /teams/
Disallow: /organizations/
Disallow: /platform-admin/
Disallow: /invitations/
Disallow: /organization-invitations/
Disallow: /join/
Disallow: /reset-password/

Sitemap: ` + urls.To(r, "/sitemap.xml") + "\n")
}
