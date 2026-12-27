package dashboard

import (
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"
	"strings"
)

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	teamID, _ := r.Session().Value[int64]("current_team_id")
	membership, err := model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).WhereEq("team_id", teamID).With("team").First(r)
	if db.IsNotFound(err) {
		membership, err = model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).With("team").OrderBy("id").First(r)
	}
	if db.IsNotFound(err) {
		return web.Redirect("/teams/new")
	}
	if err != nil {
		return web.Fail(err)
	}
	team := membership.Team
	r.Session().Put("current_team_id", team.ID)
	members, err := model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).With("user").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	summaries := make([]map[string]any, 0, len(members))
	for _, member := range members {
		summaries = append(summaries, map[string]any{"id": member.UserID, "name": member.User.Name, "email": member.User.Email, "owner": member.UserID == team.OwnerID, "membership_id": member.ID, "role": member.Role})
	}
	canInvite := team.OwnerID == user.ID || membership.Role == models.TeamAdmin
	props := inertia.Props{"team": team, "members": summaries, "canInvite": canInvite, "canManageRoles": team.OwnerID == user.ID}
	if canInvite {
		invitations, err := model.Query[models.TeamInvitation]().WhereEq("team_id", team.ID).WhereNull("accepted_at").OrderByDesc("created_at").OrderByDesc("id").Get(r)
		if err != nil {
			return web.Fail(err)
		}
		props["invitations"] = invitations
		props["teamCode"] = team.Code
		link, err := urls.Route(r, "team-joins.show", "code", strings.ToLower(team.Code))
		if err != nil {
			return web.Fail(err)
		}
		props["joinLink"] = link
	}
	return inertia.Render("Dashboard", props)
}
