package platformadmin

import (
	"context"
	"slices"
	"strings"

	"app/actions"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type planInput struct {
	Audience      string   `json:"audience"`
	Name          string   `json:"name"`
	Description   string   `json:"description"`
	Currency      string   `json:"currency"`
	PriceMonthly  int64    `json:"price_monthly"`
	PriceYearly   int64    `json:"price_yearly"`
	Modules       []string `json:"modules"`
	Highlights    []string `json:"highlights"`
	MaxMembers    int64    `json:"max_members"`
	MaxWorkspaces int64    `json:"max_workspaces"`
	MaxProjects   int64    `json:"max_projects"`
	IsDefault     bool     `json:"is_default"`
	IsActive      bool     `json:"is_active"`
}

func (f *planInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Audience, rule.Required, rule.In(models.PlanForOrganizations, models.PlanForIndividuals)),
		rule.Field(&f.Name, rule.Required, rule.Max(80)),
		rule.Field(&f.Description, rule.Max(400)),
		rule.Field(&f.Currency, rule.Required, rule.Size(3)),
		rule.Field(&f.PriceMonthly, rule.Min(0), rule.Max(1_000_000_000)),
		rule.Field(&f.PriceYearly, rule.Min(0), rule.Max(1_000_000_000)),
		rule.Field(&f.Modules, rule.Each(rule.In(models.PlanModules...))),
		rule.Field(&f.Highlights, rule.Max(30), rule.Each(rule.Max(160))),
		rule.Field(&f.MaxMembers, rule.Min(0), rule.Max(1_000_000)),
		rule.Field(&f.MaxWorkspaces, rule.Min(0), rule.Max(1_000_000)),
		rule.Field(&f.MaxProjects, rule.Min(0), rule.Max(1_000_000)),
	)
}

// individualModules are the only ones a workspace outside an organization can use.
var individualModules = []string{models.ModuleChat, models.ModuleCalendar}

func (f planInput) fill(plan *models.Plan) {
	modules := []string{}
	for _, module := range models.PlanModules {
		if slices.Contains(f.Modules, module) && (plan.Audience == models.PlanForOrganizations || slices.Contains(individualModules, module)) {
			modules = append(modules, module)
		}
	}
	highlights := []string{}
	for _, line := range f.Highlights {
		if line = strings.TrimSpace(line); line != "" {
			highlights = append(highlights, line)
		}
	}
	plan.Name, plan.Description, plan.Currency = strings.TrimSpace(f.Name), strings.TrimSpace(f.Description), strings.ToUpper(f.Currency)
	plan.PriceMonthly, plan.PriceYearly = f.PriceMonthly, f.PriceYearly
	plan.Modules, plan.Highlights = db.NewJSON(modules), db.NewJSON(highlights)
	plan.MaxMembers, plan.MaxWorkspaces, plan.MaxProjects = f.MaxMembers, f.MaxWorkspaces, f.MaxProjects
}

func Plans(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	plans, err := model.Query[models.Plan]().OrderByDesc("audience").OrderBy("position").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	accounts, err := planAccounts(r, plans)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Plans", inertia.Props{"plans": plans, "accounts": accounts, "modules": models.PlanModules}).
		WithHeader("Cache-Control", private)
}

// planAccounts counts the accounts on each plan, putting those with no plan of their own on the default.
func planAccounts(ctx context.Context, plans []models.Plan) (map[int64]int, error) {
	organizations, err := db.Table("organizations").Pluck[*int64](ctx, "plan_id")
	if err != nil {
		return nil, err
	}
	individuals, err := db.Table("users").WhereEq("workspace_mode", "individual").Pluck[*int64](ctx, "plan_id")
	if err != nil {
		return nil, err
	}
	counts := map[int64]int{}
	for audience, chosen := range map[string][]*int64{models.PlanForOrganizations: organizations, models.PlanForIndividuals: individuals} {
		var fallback int64
		for _, plan := range plans {
			if plan.Audience == audience && plan.IsDefault {
				fallback = plan.ID
			}
		}
		for _, id := range chosen {
			if id != nil {
				counts[*id]++
			} else if fallback != 0 {
				counts[fallback]++
			}
		}
	}
	return counts, nil
}

func StorePlan(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	input, err := r.Validate[planInput]()
	if err != nil {
		return web.Fail(err)
	}
	plan := models.Plan{Audience: input.Audience, IsActive: true}
	input.fill(&plan)
	return savePlan(r, &plan, input, "plan.created", "Plan added.")
}

// UpdatePlan keeps the audience: the accounts already on the plan are of that kind.
func UpdatePlan(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	plan, err := model.FromRoute[models.Plan](r, "plan")
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[planInput]()
	if err != nil {
		return web.Fail(err)
	}
	if plan.IsDefault && (!input.IsDefault || !input.IsActive) {
		return web.Invalid("is_default", "This is the default plan. Make another plan the default first.")
	}
	input.fill(&plan)
	plan.IsActive = input.IsActive
	return savePlan(r, &plan, input, "plan.updated", "Plan saved.")
}

func savePlan(r *web.Request, plan *models.Plan, input planInput, action, flash string) *web.Response {
	if input.IsDefault && !plan.IsActive {
		return web.Invalid("is_default", "An archived plan cannot be the default.")
	}
	err := db.Transaction(r, func(ctx context.Context) error {
		if input.IsDefault && !plan.IsDefault {
			if _, err := model.Query[models.Plan]().WhereEq("audience", plan.Audience).Update(ctx, db.Values{"is_default": false}); err != nil {
				return err
			}
			plan.IsDefault = true
		}
		if plan.ID == 0 {
			count, err := model.Query[models.Plan]().WhereEq("audience", plan.Audience).Count(ctx)
			if err != nil {
				return err
			}
			plan.Position = int64(count)
			if err := model.Create(ctx, plan); err != nil {
				return err
			}
		} else if err := model.Save(ctx, plan); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), action, plan.Name, plan.Audience)
	})
	if db.IsUniqueViolation(err) {
		return web.Invalid("name", "There is already a plan with that name for this kind of account.")
	}
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", flash)
	return web.RedirectRoute("platform-admin.plans")
}

func DestroyPlan(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	plan, err := model.FromRoute[models.Plan](r, "plan")
	if err != nil {
		return web.Fail(err)
	}
	if plan.IsDefault {
		return web.Invalid("plan", "This is the default plan. Make another plan the default first.")
	}
	accounts, err := planAccounts(r, []models.Plan{})
	if err != nil {
		return web.Fail(err)
	}
	if accounts[plan.ID] > 0 {
		return web.Invalid("plan", "Accounts are on this plan. Move them to another plan, or archive this one instead.")
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Delete(ctx, &plan); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), "plan.deleted", plan.Name, plan.Audience)
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Plan deleted.")
	return web.RedirectRoute("platform-admin.plans")
}
