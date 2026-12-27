package memberroles

import (
	"app/models"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type RoleChange struct {
	Role string `json:"role"`
}

func (f *RoleChange) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Role, rule.Required, rule.In(models.TeamAdmin, models.TeamMember, models.TeamGuest)))
}

// Update lets the team owner set another member's role.
func Update(r *web.Request) *web.Response {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return web.Fail(err)
	}
	if team.OwnerID != models.CurrentUser(r).ID {
		return web.Abort(403)
	}
	membership, err := model.FromRoute[models.TeamMembership](r, "member")
	if err != nil {
		return web.Fail(err)
	}
	if membership.TeamID != team.ID || membership.UserID == team.OwnerID {
		return web.Abort(404)
	}
	input, err := r.Validate[RoleChange]()
	if err != nil {
		return web.Fail(err)
	}
	membership.Role = input.Role
	if err := model.Save(r, &membership); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Role updated.")
	return web.RedirectRoute("dashboard")
}
