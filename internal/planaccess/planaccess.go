// Package planaccess holds accounts to what their plan includes, and turns suspended ones away.
package planaccess

import (
	"app/actions"
	"app/models"
	"app/services"
	"net/http"
	"strings"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

// Guard stops a suspended user and anyone working in a suspended organization, then holds the request to
// the modules its plan includes. Platform administrators pass, so they can always reach the pages that lift a suspension.
type Guard struct{}

func (Guard) Handle(r *web.Request, next web.Next) *web.Response {
	user := models.CurrentUser(r)
	if user == nil || r.URL.Path == "/logout" || services.From(r).IsSuperAdmin(user.ID) {
		return next(r)
	}
	if user.SuspendedAt != nil {
		return blocked(r, inertia.Props{"reason": "account"})
	}
	organization, team, err := account(r)
	if err != nil {
		return web.Fail(err)
	}
	if organization != nil && organization.SuspendedAt != nil {
		return blocked(r, inertia.Props{"reason": "organization", "organization": organization.Name})
	}
	needed := modules(r.URL.Path)
	// Leads and expenses only exist inside an organization, so elsewhere their own routes answer.
	if len(needed) == 0 || (organization == nil && needed[0] != models.ModuleChat && needed[0] != models.ModuleCalendar) {
		return next(r)
	}
	var plan *models.Plan
	if organization != nil {
		plan, err = actions.OrganizationPlan(r, *organization)
	} else if team != nil {
		plan, err = actions.TeamPlan(r, *team)
	}
	if err != nil {
		return web.Fail(err)
	}
	for _, module := range needed {
		if !plan.Includes(module) {
			return blocked(r, inertia.Props{"reason": "module", "module": module, "plan": plan.Name})
		}
	}
	return next(r)
}

// modules names what a path needs from the plan: /teams/{team}/<area> or /organizations/{organization}/hr/<area>.
func modules(path string) []string {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	if len(parts) < 3 {
		return nil
	}
	area := parts[2]
	if parts[0] == "organizations" && area == "hr" {
		if len(parts) > 3 && startsWith(parts[3], "payroll", "salaries", "payments", "loans", "reimbursements") {
			return []string{models.ModuleHR, models.ModulePayroll}
		}
		return []string{models.ModuleHR}
	}
	if parts[0] != "teams" {
		return nil
	}
	switch {
	case startsWith(area, "chats", "channels", "direct-messages"):
		return []string{models.ModuleChat}
	case area == "calendar":
		return []string{models.ModuleCalendar}
	case startsWith(area, "lead"):
		return []string{models.ModuleLeads}
	case startsWith(area, "transaction"):
		return []string{models.ModuleExpenses}
	}
	return nil
}

func startsWith(value string, prefixes ...string) bool {
	for _, prefix := range prefixes {
		if strings.HasPrefix(value, prefix) {
			return true
		}
	}
	return false
}

// account finds the organization a request is about, and the workspace when the route names one.
func account(r *web.Request) (*models.Organization, *models.Team, error) {
	if r.PathValue("team") != "" {
		team, err := model.FromRoute[models.Team](r, "team")
		if err != nil || team.OrganizationID == nil {
			return nil, &team, err
		}
		organization, err := model.Find[models.Organization](r, *team.OrganizationID)
		return &organization, &team, err
	}
	if r.PathValue("organization") != "" {
		organization, err := model.FromRoute[models.Organization](r, "organization")
		return &organization, nil, err
	}
	return nil, nil, nil
}

func blocked(r *web.Request, props inertia.Props) *web.Response {
	if r.Method != http.MethodGet {
		return web.Abort(http.StatusForbidden)
	}
	return inertia.Render("Blocked", props).WithStatus(http.StatusForbidden)
}
