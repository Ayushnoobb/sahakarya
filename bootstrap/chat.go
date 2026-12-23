package bootstrap

import (
	"app/actions"
	"app/models"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func shareChat(r *web.Request, props inertia.Props, teamIDs []int64, userID int64) error {
	navigation, err := actions.ChatNavigation(r, teamIDs, userID)
	if err != nil {
		return err
	}
	members, err := model.Query[models.TeamMembership]().WhereIn("team_id", teamIDs).With("user").OrderBy("id").Get(r)
	if err != nil {
		return err
	}
	people := make([]map[string]any, 0, len(members))
	for _, member := range members {
		people = append(people, map[string]any{"id": member.UserID, "team_id": member.TeamID, "name": member.User.Name})
	}
	props["chatRooms"] = navigation
	props["chatMembers"] = people
	return nil
}
