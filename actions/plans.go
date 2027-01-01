package actions

import (
	"app/models"
	"context"
	"fmt"
	"slices"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
)

// planFor resolves the plan an account is on. An account with no plan of its own, or whose plan has run out,
// is on the default for its kind. Nil means no plan applies, which holds nothing back.
func planFor(ctx context.Context, audience string, planID *int64, expires *time.Time) (*models.Plan, error) {
	if planID != nil && (expires == nil || expires.After(date.Now(ctx))) {
		plan, err := model.Find[models.Plan](ctx, *planID)
		if err == nil {
			return &plan, nil
		}
		if !db.IsNotFound(err) {
			return nil, err
		}
	}
	plan, err := model.Query[models.Plan]().WhereEq("audience", audience).WhereEq("is_default", true).First(ctx)
	if db.IsNotFound(err) {
		return nil, nil
	}
	return &plan, err
}

func OrganizationPlan(ctx context.Context, organization models.Organization) (*models.Plan, error) {
	return planFor(ctx, models.PlanForOrganizations, organization.PlanID, organization.PlanExpiresAt)
}

func UserPlan(ctx context.Context, user models.User) (*models.Plan, error) {
	return planFor(ctx, models.PlanForIndividuals, user.PlanID, user.PlanExpiresAt)
}

// TeamPlan is the plan of the organization a workspace belongs to, or of its owner when it stands alone.
func TeamPlan(ctx context.Context, team models.Team) (*models.Plan, error) {
	if team.OrganizationID != nil {
		organization, err := model.Find[models.Organization](ctx, *team.OrganizationID)
		if err != nil {
			return nil, err
		}
		return OrganizationPlan(ctx, organization)
	}
	owner, err := model.Find[models.User](ctx, team.OwnerID)
	if err != nil {
		return nil, err
	}
	return UserPlan(ctx, owner)
}

// TeamModules lists, for each workspace, the modules its plan includes.
func TeamModules(ctx context.Context, teams []models.Team) (map[int64][]string, error) {
	modules := make(map[int64][]string, len(teams))
	known := map[string][]string{}
	for _, team := range teams {
		key := fmt.Sprint("u", team.OwnerID)
		if team.OrganizationID != nil {
			key = fmt.Sprint("o", *team.OrganizationID)
		}
		if _, ok := known[key]; !ok {
			plan, err := TeamPlan(ctx, team)
			if err != nil {
				return nil, err
			}
			known[key] = plan.ModuleList()
		}
		modules[team.ID] = known[key]
	}
	return modules, nil
}

// OrganizationPeople are the users who take a seat in an organization: anyone in a branch, and its active staff.
func OrganizationPeople(ctx context.Context, organizationID int64) ([]int64, error) {
	teams := model.Query[models.Team]().WhereEq("organization_id", organizationID).Select("id")
	people, err := model.Query[models.TeamMembership]().WhereIn("team_id", teams).Pluck[int64](ctx, "user_id")
	if err != nil {
		return nil, err
	}
	staff, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", organizationID).WhereEq("active", true).Pluck[int64](ctx, "user_id")
	if err != nil {
		return nil, err
	}
	people = append(people, staff...)
	slices.Sort(people)
	return slices.Compact(people), nil
}

// CheckOrganizationSeat refuses a new person once the organization's plan has no seat left for them.
func CheckOrganizationSeat(ctx context.Context, organizationID, userID int64) error {
	organization, err := model.Find[models.Organization](ctx, organizationID)
	if err != nil {
		return err
	}
	plan, err := OrganizationPlan(ctx, organization)
	if err != nil || plan == nil || plan.MaxMembers == 0 {
		return err
	}
	people, err := OrganizationPeople(ctx, organizationID)
	if err != nil || slices.Contains(people, userID) || int64(len(people)) < plan.MaxMembers {
		return err
	}
	return planLimit("email", "people", plan)
}

// CheckTeamSeat does the same for a workspace: its organization's seats, or its own when it stands alone.
func CheckTeamSeat(ctx context.Context, teamID, userID int64) error {
	team, err := model.Find[models.Team](ctx, teamID)
	if err != nil {
		return err
	}
	if team.OrganizationID != nil {
		return CheckOrganizationSeat(ctx, *team.OrganizationID, userID)
	}
	plan, err := TeamPlan(ctx, team)
	if err != nil || plan == nil || plan.MaxMembers == 0 {
		return err
	}
	members, err := model.Query[models.TeamMembership]().WhereEq("team_id", teamID).Count(ctx)
	if err != nil || int64(members) < plan.MaxMembers {
		return err
	}
	return planLimit("email", "people", plan)
}

func checkWorkspaceLimit(ctx context.Context, ownerID int64, organizationID *int64) error {
	query := model.Query[models.Team]().WhereEq("owner_id", ownerID).WhereNull("organization_id")
	var plan *models.Plan
	if organizationID != nil {
		organization, err := model.Find[models.Organization](ctx, *organizationID)
		if err != nil {
			return err
		}
		if plan, err = OrganizationPlan(ctx, organization); err != nil {
			return err
		}
		query = model.Query[models.Team]().WhereEq("organization_id", *organizationID)
	} else {
		owner, err := model.Find[models.User](ctx, ownerID)
		if err != nil {
			return err
		}
		if plan, err = UserPlan(ctx, owner); err != nil {
			return err
		}
	}
	if plan == nil || plan.MaxWorkspaces == 0 {
		return nil
	}
	count, err := query.Count(ctx)
	if err != nil || int64(count) < plan.MaxWorkspaces {
		return err
	}
	return planLimit("name", "workspaces", plan)
}

// CheckProjectLimit counts projects across every workspace the plan covers.
func CheckProjectLimit(ctx context.Context, team models.Team) error {
	plan, err := TeamPlan(ctx, team)
	if err != nil || plan == nil || plan.MaxProjects == 0 {
		return err
	}
	teams := model.Query[models.Team]().WhereEq("owner_id", team.OwnerID).WhereNull("organization_id").Select("id")
	if team.OrganizationID != nil {
		teams = model.Query[models.Team]().WhereEq("organization_id", *team.OrganizationID).Select("id")
	}
	count, err := model.Query[models.Project]().WhereIn("team_id", teams).Count(ctx)
	if err != nil || int64(count) < plan.MaxProjects {
		return err
	}
	return planLimit("name", "projects", plan)
}

func planLimit(field, what string, plan *models.Plan) error {
	limit := map[string]int64{"people": plan.MaxMembers, "workspaces": plan.MaxWorkspaces, "projects": plan.MaxProjects}[what]
	return invalidTeamField(field, fmt.Sprintf("The %s plan allows %d %s, and all of them are in use. Ask Sahakarya about a larger plan.", plan.Name, limit, what))
}

// RecordPlatformEvent keeps a line in the administrators' log.
func RecordPlatformEvent(ctx context.Context, admin *models.User, action, subject, detail string) error {
	return model.Create(ctx, &models.PlatformEvent{AdminID: &admin.ID, AdminName: admin.Name, Action: action, Subject: subject, Detail: detail})
}
