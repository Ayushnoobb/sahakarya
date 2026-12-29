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
	employees := map[int64]models.OrganizationMember{}
	var organization models.Organization
	if team.OrganizationID != nil {
		if organization, err = model.Find[models.Organization](r, *team.OrganizationID); err != nil {
			return web.Fail(err)
		}
		records, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", organization.ID).WhereEq("active", true).Get(r)
		if err != nil {
			return web.Fail(err)
		}
		for _, record := range records {
			employees[record.UserID] = record
		}
	}
	summaries := make([]map[string]any, 0, len(members))
	for _, member := range members {
		summary := map[string]any{"id": member.UserID, "name": member.User.Name, "email": member.User.Email, "owner": member.UserID == team.OwnerID, "membership_id": member.ID, "role": member.Role}
		if employee, ok := employees[member.UserID]; ok {
			summary["employee"] = map[string]any{"id": employee.ID, "role": employee.Role, "job_title": employee.JobTitle}
		}
		summaries = append(summaries, summary)
	}
	canInvite := team.OwnerID == user.ID || membership.Role == models.TeamAdmin
	props := inertia.Props{"team": team, "members": summaries, "canInvite": canInvite, "canManageRoles": team.OwnerID == user.ID}
	if organization.ID != 0 && organization.HREnabled {
		viewer := employees[user.ID]
		props["staffing"] = map[string]any{
			"organization_id": organization.ID, "manage": organization.OwnerID == user.ID || viewer.ManagesPeople(),
			"profiles": organization.OwnerID == user.ID || viewer.ManagesPay(),
		}
	}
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
