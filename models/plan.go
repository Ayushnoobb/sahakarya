package models

import (
	"slices"
	"time"

	"go.laravel.com/db"
)

const (
	PlanForOrganizations = "organization"
	PlanForIndividuals   = "individual"

	ModuleChat     = "chat"
	ModuleCalendar = "calendar"
	ModuleHR       = "hr"
	ModulePayroll  = "payroll"
	ModuleLeads    = "leads"
	ModuleExpenses = "expenses"
)

// PlanModules are the parts of the app a plan can include. Projects and tasks are in every plan.
var PlanModules = []string{ModuleChat, ModuleCalendar, ModuleHR, ModulePayroll, ModuleLeads, ModuleExpenses}

// Plan is what an organization or an individual account is allowed to use. A limit of zero means no limit.
type Plan struct {
	ID            int64             `json:"id"`
	Audience      string            `json:"audience"`
	Name          string            `json:"name"`
	Description   string            `json:"description"`
	Currency      string            `json:"currency" db:",default"`
	PriceMonthly  int64             `json:"price_monthly"`
	PriceYearly   int64             `json:"price_yearly"`
	Modules       db.JSON[[]string] `json:"modules"`
	Highlights    db.JSON[[]string] `json:"highlights"`
	MaxMembers    int64             `json:"max_members"`
	MaxWorkspaces int64             `json:"max_workspaces"`
	MaxProjects   int64             `json:"max_projects"`
	IsDefault     bool              `json:"is_default"`
	IsActive      bool              `json:"is_active" db:",default"`
	Position      int64             `json:"position"`
	CreatedAt     time.Time         `json:"created_at"`
	UpdatedAt     time.Time         `json:"updated_at"`
}

// Includes reports whether the plan has the module. No plan at all means nothing is held back.
func (p *Plan) Includes(module string) bool {
	return p == nil || slices.Contains(p.Modules.V, module)
}

func (p *Plan) ModuleList() []string {
	if p == nil {
		return PlanModules
	}
	return p.Modules.V
}

// PlatformEvent records what a platform administrator did, and to whom.
type PlatformEvent struct {
	ID        int64     `json:"id"`
	AdminID   *int64    `json:"admin_id"`
	AdminName string    `json:"admin_name"`
	Action    string    `json:"action"`
	Subject   string    `json:"subject"`
	Detail    string    `json:"detail"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
