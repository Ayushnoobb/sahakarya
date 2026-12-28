package bootstrap

import (
	"app/models"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func shareCalendars(r *web.Request, props inertia.Props, userID int64, memberships []models.TeamMembership) error {
	ids, err := model.Query[models.OrganizationMember]().WhereEq("user_id", userID).WhereEq("active", true).
		Pluck[int64](r, "organization_id")
	if err != nil {
		return err
	}
	for _, membership := range memberships {
		if membership.Team.OrganizationID != nil {
			ids = append(ids, *membership.Team.OrganizationID)
		}
	}
	orgs, err := model.Query[models.Organization]().WhereEq("owner_id", userID).OrWhereGroup(func(query *model.Builder[models.Organization]) *model.Builder[models.Organization] {
		return query.WhereIn("id", ids)
	}).Get(r)
	if err != nil {
		return err
	}
	type organizationCalendar struct {
		Mode    string `json:"mode"`
		CanEdit bool   `json:"canEdit"`
	}
	orgCalendars := make(map[int64]organizationCalendar, len(orgs))
	for _, org := range orgs {
		orgCalendars[org.ID] = organizationCalendar{Mode: org.CalendarMode, CanEdit: org.OwnerID == userID}
	}
	editableTeams := make([]int64, 0)
	for _, membership := range memberships {
		team := membership.Team
		orgOwner := team.OrganizationID != nil && orgCalendars[*team.OrganizationID].CanEdit
		if team.OwnerID == userID || orgOwner || membership.Role == models.TeamAdmin {
			editableTeams = append(editableTeams, team.ID)
		}
	}
	props["organizationCalendars"], props["editableTeamCalendars"] = orgCalendars, editableTeams
	return nil
}
