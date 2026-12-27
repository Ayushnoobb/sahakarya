package organizations

import (
	"context"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/urls"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/internal/identity"
	"app/mails"
	"app/models"
)

type NewOrganization struct {
	Name string `json:"name"`
}

func (f *NewOrganization) Rules() validation.Rules {
	f.Name = strings.TrimSpace(f.Name)
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(100)))
}

func Index(r *web.Request) *web.Response {
	ownerID := models.CurrentUser(r).ID
	organizations, err := model.Query[models.Organization]().WhereEq("owner_id", ownerID).OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	memberships, err := model.Query[models.OrganizationMember]().WhereEq("user_id", ownerID).WhereEq("active", true).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	membershipIDs := make([]int64, 0, len(memberships))
	branchAdminIDs := make([]int64, 0, len(organizations)+len(memberships))
	for _, org := range organizations {
		branchAdminIDs = append(branchAdminIDs, org.ID)
	}
	for _, membership := range memberships {
		membershipIDs = append(membershipIDs, membership.OrganizationID)
		if membership.Role == models.OrganizationHRAdmin {
			branchAdminIDs = append(branchAdminIDs, membership.OrganizationID)
		}
	}
	memberOrganizations, err := model.Query[models.Organization]().WhereIn("id", membershipIDs).
		Where("owner_id", "!=", ownerID).OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	organizations = append(organizations, memberOrganizations...)
	workspaceIDs, err := model.Query[models.TeamMembership]().WhereEq("user_id", ownerID).Pluck[int64](r, "team_id")
	if err != nil {
		return web.Fail(err)
	}
	workspaces, err := model.Query[models.Team]().WhereIn("id", workspaceIDs).WhereNotNull("organization_id").OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	organizationIDs := make([]int64, 0, len(organizations))
	for _, org := range organizations {
		organizationIDs = append(organizationIDs, org.ID)
	}
	employees, err := model.Query[models.OrganizationMember]().WhereIn("organization_id", organizationIDs).
		WhereEq("active", true).Pluck[int64](r, "organization_id")
	if err != nil {
		return web.Fail(err)
	}
	organizationWorkspaceIDs := make([]int64, 0, len(workspaces))
	for _, workspace := range workspaces {
		organizationWorkspaceIDs = append(organizationWorkspaceIDs, workspace.ID)
	}
	members, err := model.Query[models.TeamMembership]().WhereIn("team_id", organizationWorkspaceIDs).Pluck[int64](r, "team_id")
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Organizations/Index", inertia.Props{
		"organizations": organizations, "workspaces": workspaces, "viewerId": ownerID, "branchAdminIds": branchAdminIDs,
		"employeeCounts": tally(employees), "memberCounts": tally(members),
	})
}

func tally(ids []int64) map[int64]int {
	counts := make(map[int64]int, len(ids))
	for _, id := range ids {
		counts[id]++
	}
	return counts
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[NewOrganization]()
	if err != nil {
		return web.Fail(err)
	}
	owner := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := model.Query[models.User]().WhereEq("id", owner.ID).LockForUpdate().First(ctx); err != nil {
			return err
		}
		owns, err := model.Query[models.Organization]().WhereEq("owner_id", owner.ID).Exists(ctx)
		if err != nil {
			return err
		}
		member, err := model.Query[models.OrganizationMember]().WhereEq("user_id", owner.ID).WhereEq("active", true).Exists(ctx)
		if err != nil {
			return err
		}
		if owns || member {
			var fields validation.Errors
			fields.Add("name", "You already belong to an organization. Add a branch to organize more workspaces.")
			return &web.InputError{Fields: fields}
		}
		organization := models.Organization{Name: input.Name, OwnerID: owner.ID}
		if err := model.Create(ctx, &organization); err != nil {
			return err
		}
		if _, err := model.Query[models.User]().WhereEq("id", owner.ID).Update(ctx, db.Values{"workspace_mode": identity.OrganizationWorkspace}); err != nil {
			return err
		}
		return actions.MailUser(ctx, *owner, mails.OrganizationCreated(organization.Name, urls.To(ctx, "/organizations")))
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("organizations.index")
}
