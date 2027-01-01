package platformadmin

import (
	"context"
	"time"

	"app/actions"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

// chosenPlan resolves the plan an administrator picked. Zero puts the account back on the default plan.
func chosenPlan(r *web.Request, input membership, audience string) (*int64, *time.Time, string, *web.Response) {
	if input.PlanID == 0 {
		return nil, nil, "the default plan", nil
	}
	plan, err := model.Query[models.Plan]().WhereEq("id", input.PlanID).WhereEq("audience", audience).WhereEq("is_active", true).First(r)
	if db.IsNotFound(err) {
		return nil, nil, "", web.Invalid("plan_id", "Choose a plan that is open to this kind of account.")
	}
	if err != nil {
		return nil, nil, "", web.Fail(err)
	}
	var expires *time.Time
	if input.ExpiresOn != nil {
		// The plan lasts through the day it is said to end on.
		end := input.ExpiresOn.In(time.UTC).Add(24 * time.Hour)
		if !end.After(date.Now(r)) {
			return nil, nil, "", web.Invalid("expires_on", "Choose a day that has not passed.")
		}
		expires = &end
	}
	detail := plan.Name
	if input.ExpiresOn != nil {
		detail += " until " + input.ExpiresOn.String()
	}
	return &plan.ID, expires, detail, nil
}

func UpdateOrganizationPlan(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[membership]()
	if err != nil {
		return web.Fail(err)
	}
	planID, expires, detail, invalid := chosenPlan(r, input, models.PlanForOrganizations)
	if invalid != nil {
		return invalid
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, &org, db.Values{"plan_id": planID, "plan_expires_at": expires, "plan_note": input.Note}); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), "organization.plan", org.Name, detail)
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Plan updated.")
	return web.RedirectRoute("platform-admin.organization", "organization", org.ID)
}

func UpdateUserPlan(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[membership]()
	if err != nil {
		return web.Fail(err)
	}
	planID, expires, detail, invalid := chosenPlan(r, input, models.PlanForIndividuals)
	if invalid != nil {
		return invalid
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, &user, db.Values{"plan_id": planID, "plan_expires_at": expires, "plan_note": input.Note}); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), "user.plan", user.Email, detail)
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Plan updated.")
	return web.RedirectRoute("platform-admin.user", "user", user.ID)
}

func SuspendOrganization(r *web.Request) *web.Response {
	return suspendOrganization(r, true)
}

func ReactivateOrganization(r *web.Request) *web.Response {
	return suspendOrganization(r, false)
}

func suspendOrganization(r *web.Request, suspend bool) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	values, action, reason, err := suspensionValues(r, suspend, "organization")
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, &org, values); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), action, org.Name, reason)
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("platform-admin.organization", "organization", org.ID)
}

func SuspendUser(r *web.Request) *web.Response {
	return suspendUser(r, true)
}

func ReactivateUser(r *web.Request) *web.Response {
	return suspendUser(r, false)
}

func suspendUser(r *web.Request, suspend bool) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	if suspend && isSuperAdmin(r, user.ID) {
		return web.Invalid("reason", "A platform administrator cannot be suspended.")
	}
	values, action, reason, err := suspensionValues(r, suspend, "user")
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, &user, values); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), action, user.Email, reason)
	})
	if err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("platform-admin.user", "user", user.ID)
}

func suspensionValues(r *web.Request, suspend bool, kind string) (db.Values, string, string, error) {
	if !suspend {
		inertia.Flash(r, "status", "Access restored.")
		return db.Values{"suspended_at": nil, "suspended_reason": ""}, kind + ".reactivated", "", nil
	}
	input, err := r.Validate[suspensionInput]()
	if err != nil {
		return nil, "", "", err
	}
	inertia.Flash(r, "status", "Access suspended.")
	return db.Values{"suspended_at": date.Now(r), "suspended_reason": input.Reason}, kind + ".suspended", input.Reason, nil
}
