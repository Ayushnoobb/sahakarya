package platformadmin

import (
	"fmt"
	"time"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func Dashboard(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	now := date.Now(r)
	month := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())
	soon := now.Add(30 * 24 * time.Hour)
	totals := map[string]int{}
	for name, count := range map[string]func() (int, error){
		"organizations": func() (int, error) { return model.Query[models.Organization]().Count(r) },
		"users":         func() (int, error) { return model.Query[models.User]().Count(r) },
		"individuals": func() (int, error) {
			return model.Query[models.User]().WhereEq("workspace_mode", "individual").Count(r)
		},
		"workspaces": func() (int, error) { return model.Query[models.Team]().Count(r) },
		"suspended_organizations": func() (int, error) {
			return model.Query[models.Organization]().WhereNotNull("suspended_at").Count(r)
		},
		"suspended_users": func() (int, error) { return model.Query[models.User]().WhereNotNull("suspended_at").Count(r) },
		"new_organizations": func() (int, error) {
			return model.Query[models.Organization]().Where("created_at", ">=", month).Count(r)
		},
		"new_users": func() (int, error) { return model.Query[models.User]().Where("created_at", ">=", month).Count(r) },
	} {
		total, err := count()
		if err != nil {
			return web.Fail(err)
		}
		totals[name] = total
	}
	plans, err := model.Query[models.Plan]().OrderByDesc("audience").OrderBy("position").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	accounts, err := planAccounts(r, plans)
	if err != nil {
		return web.Fail(err)
	}
	expiringOrganizations, err := model.Query[models.Organization]().WhereNotNull("plan_id").Where("plan_expires_at", "<=", soon).
		OrderBy("plan_expires_at").Limit(20).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	expiringUsers, err := model.Query[models.User]().WhereNotNull("plan_id").Where("plan_expires_at", "<=", soon).
		OrderBy("plan_expires_at").Limit(20).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	expiring := []map[string]any{}
	for _, organization := range expiringOrganizations {
		expiring = append(expiring, map[string]any{
			"href": fmt.Sprintf("/platform-admin/organizations/%d", organization.ID), "name": organization.Name,
			"kind": "Organization", "plan_id": organization.PlanID, "expires_at": organization.PlanExpiresAt,
		})
	}
	for _, user := range expiringUsers {
		expiring = append(expiring, map[string]any{
			"href": fmt.Sprintf("/platform-admin/users/%d", user.ID), "name": user.Name,
			"kind": "Individual", "plan_id": user.PlanID, "expires_at": user.PlanExpiresAt,
		})
	}
	newest, err := model.Query[models.Organization]().OrderByDesc("id").Limit(6).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	events, err := model.Query[models.PlatformEvent]().OrderByDesc("id").Limit(8).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Dashboard", inertia.Props{
		"totals": totals, "plans": plans, "accounts": accounts, "expiring": expiring, "newest": newest, "events": events,
	}).WithHeader("Cache-Control", private)
}

func Activity(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	events, err := model.Query[models.PlatformEvent]().OrderByDesc("id").Paginate(r, r.Page(40))
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Activity", inertia.Props{"events": events}).WithHeader("Cache-Control", private)
}
