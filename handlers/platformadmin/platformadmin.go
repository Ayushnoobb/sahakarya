package platformadmin

import (
	"context"

	"app/models"
	"app/services"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func allowed(r *web.Request) bool {
	user := models.CurrentUser(r)
	return user != nil && services.From(r).IsSuperAdmin(user.ID)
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
