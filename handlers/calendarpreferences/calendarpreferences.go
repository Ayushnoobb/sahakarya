package calendarpreferences

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Input struct {
	Mode string `json:"calendar_mode"`
}

func (f *Input) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Mode, rule.In("", "AD", "BS")))
}

func UpdateOrganization(r *web.Request) *web.Response {
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	if org.OwnerID != models.CurrentUser(r).ID {
		return web.Abort(403)
	}
	input, err := r.Validate[Input]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Mode == "" {
		return web.Back().WithError("calendar_mode", "Choose AD or BS for the organization.")
	}
	_, err = model.Query[models.Organization]().WhereEq("id", org.ID).
		Update(r, db.Values{"calendar_mode": input.Mode})
	if err != nil {
		return web.Fail(err)
	}
	return web.Back()
}

func UpdateTeam(r *web.Request) *web.Response {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	permitted := team.OwnerID == userID
	if !permitted && team.OrganizationID != nil {
		permitted, err = model.Query[models.Organization]().WhereEq("id", *team.OrganizationID).
			WhereEq("owner_id", userID).Exists(r)
		if err != nil {
			return web.Fail(err)
		}
	}
	if !permitted {
		permitted, err = model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).
			WhereEq("user_id", userID).WhereEq("role", models.TeamAdmin).Exists(r)
		if err != nil {
			return web.Fail(err)
		}
	}
	if !permitted {
		return web.Abort(403)
	}
	input, err := r.Validate[Input]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Mode == "" && team.OrganizationID == nil {
		return web.Back().WithError("calendar_mode", "Choose AD or BS for the workspace.")
	}
	_, err = model.Query[models.Team]().WhereEq("id", team.ID).Update(r, db.Values{"calendar_mode": input.Mode})
	if err != nil {
		return web.Fail(err)
	}
	return web.Back()
}
