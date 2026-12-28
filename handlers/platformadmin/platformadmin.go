package platformadmin

import (
	"context"

	"app/internal/identity"
	"app/models"
	"app/services"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func allowed(r *web.Request) bool {
	user := models.CurrentUser(r)
	return user != nil && services.From(r).IsSuperAdmin(user.ID)
}

func Organizations(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	organizations, err := model.Query[models.Organization]().OrderBy("name").OrderBy("id").Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Index", inertia.Props{"organizations": organizations}).WithHeader("Cache-Control", "private, no-store")
}

func Individuals(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	users, err := model.Query[models.User]().WhereEq("workspace_mode", identity.IndividualWorkspace).
		OrderBy("name").OrderBy("id").Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Index", inertia.Props{"individuals": users}).WithHeader("Cache-Control", "private, no-store")
}

func Organization(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	branches, err := model.Query[models.Team]().WhereEq("organization_id", org.ID).OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Organization", inertia.Props{"organization": org, "branches": branches}).WithHeader("Cache-Control", "private, no-store")
}

type jurisdictionInput struct {
	Jurisdiction string `json:"payroll_jurisdiction"`
	BranchID     int64  `json:"branch_id"`
}

func (f *jurisdictionInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Jurisdiction, rule.In("", models.PayrollNepal, models.PayrollIndia)),
		rule.Field(&f.BranchID, rule.Min(0)),
	)
}

func UpdatePayrollJurisdiction(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[jurisdictionInput]()
	if err != nil {
		return web.Fail(err)
	}
	if input.BranchID == 0 && input.Jurisdiction == "" {
		var fields validation.Errors
		fields.Add("payroll_jurisdiction", "Select the organization’s payroll jurisdiction.")
		return web.Fail(&web.InputError{Fields: fields})
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		current, err := model.Query[models.Organization]().WhereEq("id", org.ID).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		if input.BranchID == 0 {
			current.PayrollJurisdiction = input.Jurisdiction
			return model.Save(ctx, &current)
		}
		branch, err := model.Query[models.Team]().WhereEq("organization_id", current.ID).WhereEq("id", input.BranchID).First(ctx)
		if db.IsNotFound(err) {
			var fields validation.Errors
			fields.Add("branch_id", "Select a branch in this organization.")
			return &web.InputError{Fields: fields}
		}
		if err != nil {
			return err
		}
		branch.PayrollJurisdiction = input.Jurisdiction
		return model.Save(ctx, &branch)
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("platform-admin.organization", "organization", &org)
}
