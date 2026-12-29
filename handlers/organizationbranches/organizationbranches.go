package organizationbranches

import (
	"context"
	"strings"

	"app/actions"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Input struct {
	Name string `json:"name"`
}

func (f *Input) Rules() validation.Rules {
	f.Name = strings.TrimSpace(f.Name)
	return validation.For(f, rule.Field(&f.Name, rule.Required, rule.Max(100)))
}

func Store(r *web.Request) *web.Response {
	organization, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	var permitted bool
	err = db.Transaction(r, func(ctx context.Context) error {
		org, err := model.Query[models.Organization]().WhereEq("id", organization.ID).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		permitted = org.OwnerID == userID
		if !permitted {
			permitted, err = model.Query[models.OrganizationMember]().WhereEq("organization_id", org.ID).
				WhereEq("user_id", userID).WhereEq("active", true).WhereIn("role", []string{models.OrganizationHRAdmin, models.OrganizationAdmin}).Exists(ctx)
			if err != nil || !permitted {
				return err
			}
		}
		input, err := r.Validate[Input]()
		if err != nil {
			return err
		}
		return actions.CreateOrganizationBranch(ctx, org, userID, input.Name)
	})
	if err != nil {
		return web.Fail(err)
	}
	if !permitted {
		return web.Abort(404)
	}
	return web.RedirectRoute("organizations.index")
}
