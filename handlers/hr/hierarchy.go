package hr

import (
	"context"
	"fmt"

	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

type hierarchyPerson struct {
	ID           int64  `json:"id"`
	Name         string `json:"name"`
	JobTitle     string `json:"job_title"`
	Role         string `json:"role"`
	Owner        bool   `json:"owner"`
	SupervisorID *int64 `json:"supervisor_id"`
}

// ShowHierarchy is the organization chart. Everyone in the organization can see it.
func ShowHierarchy(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.organization.HREnabled {
			return redirect(a.organization.ID)
		}
		people, err := hierarchyPeople(r, a.organization)
		if err != nil {
			return web.Fail(err)
		}
		return inertia.Render("Organizations/Hierarchy", inertia.Props{
			"organization": a.organization, "admin": a.admin, "profiles": a.finance, "memberId": a.member.ID, "people": people,
		})
	})
}

// hierarchyPeople lists the active staff. Someone whose supervisor has left HR
// is shown at the top until they are given a new one.
func hierarchyPeople(ctx context.Context, organization models.Organization) ([]hierarchyPerson, error) {
	members, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", organization.ID).
		WhereEq("active", true).With("user").OrderBy("id").Get(ctx)
	if err != nil {
		return nil, err
	}
	active := make(map[int64]bool, len(members))
	for _, member := range members {
		active[member.ID] = true
	}
	people := make([]hierarchyPerson, 0, len(members))
	for _, member := range members {
		person := hierarchyPerson{
			ID: member.ID, Name: member.User.Name, JobTitle: member.JobTitle, Role: member.Role,
			Owner: member.UserID == organization.OwnerID,
		}
		if member.SupervisorID != nil && active[*member.SupervisorID] {
			person.SupervisorID = member.SupervisorID
		}
		people = append(people, person)
	}
	return people, nil
}

// reportsTo reports whether the member sits anywhere below the supervisor.
func reportsTo(ctx context.Context, member models.OrganizationMember, supervisorID int64) (bool, error) {
	if supervisorID == 0 {
		return false, nil
	}
	members, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", member.OrganizationID).WhereEq("active", true).Get(ctx)
	if err != nil {
		return false, err
	}
	above := make(map[int64]*int64, len(members))
	for _, other := range members {
		above[other.ID] = other.SupervisorID
	}
	for at, steps := member.SupervisorID, 0; at != nil && steps <= len(members); at, steps = above[*at], steps+1 {
		if *at == supervisorID {
			return true, nil
		}
	}
	return false, nil
}

type Supervisor struct {
	SupervisorID *int64 `json:"supervisor_id"`
}

func UpdateSupervisor(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		member, err := model.FromRoute[models.OrganizationMember](r, "member")
		if err != nil {
			return web.Fail(err)
		}
		if member.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		input, err := r.Bind[Supervisor]()
		if err != nil {
			return web.Fail(err)
		}
		done := backTo(r, a, web.Redirect(fmt.Sprintf("/organizations/%d/hr/hierarchy", a.organization.ID)))
		return writeThen(r, a, func(ctx context.Context) error {
			if input.SupervisorID != nil {
				if err := checkSupervisor(ctx, a.organization.ID, member.ID, *input.SupervisorID); err != nil {
					return err
				}
			}
			_, err := model.Query[models.OrganizationMember]().WhereEq("id", member.ID).
				Update(ctx, db.Values{"supervisor_id": input.SupervisorID})
			return err
		}, done)
	})
}

// checkSupervisor refuses a supervisor who already reports, directly or not, to the member.
func checkSupervisor(ctx context.Context, orgID, memberID, supervisorID int64) error {
	members, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", orgID).WhereEq("active", true).Get(ctx)
	if err != nil {
		return err
	}
	above := make(map[int64]*int64, len(members))
	for _, member := range members {
		above[member.ID] = member.SupervisorID
	}
	if _, found := above[supervisorID]; !found {
		return invalid("supervisor_id", "Choose an employee in this organization.")
	}
	for at, steps := &supervisorID, 0; at != nil && steps <= len(members); at, steps = above[*at], steps+1 {
		if *at == memberID {
			if steps == 0 {
				return invalid("supervisor_id", "Someone cannot supervise themselves.")
			}
			return invalid("supervisor_id", "This person already reports to them, so they cannot be their supervisor.")
		}
	}
	return nil
}
