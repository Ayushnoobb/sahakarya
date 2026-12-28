// Package teamaccess keeps guests of a team read-only.
package teamaccess

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

// Contributor rejects requests from team guests. Routes without a team, and
// people who are not members at all, fall through to the handler's own checks.
type Contributor struct{}

func (Contributor) Handle(r *web.Request, next web.Next) *web.Response {
	teamID, err := r.PathInt("team")
	user := models.CurrentUser(r)
	if err != nil || user == nil {
		return next(r)
	}
	membership, err := model.Query[models.TeamMembership]().WhereEq("team_id", teamID).WhereEq("user_id", user.ID).First(r)
	if err != nil && !db.IsNotFound(err) {
		return web.Fail(err)
	}
	if membership.Role == models.TeamGuest {
		return web.Abort(403)
	}
	return next(r)
}

// Branch hides a route from workspaces that do not belong to an organization.
type Branch struct{}

func (Branch) Handle(r *web.Request, next web.Next) *web.Response {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return web.Fail(err)
	}
	if team.OrganizationID == nil {
		return web.Abort(404)
	}
	return next(r)
}
