package models

import (
	"strconv"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
)

const (
	LeadFieldText        = "text"
	LeadFieldLongText    = "long_text"
	LeadFieldNumber      = "number"
	LeadFieldDate        = "date"
	LeadFieldEmail       = "email"
	LeadFieldPhone       = "phone"
	LeadFieldLink        = "link"
	LeadFieldSelect      = "select"
	LeadFieldMultiSelect = "multi_select"
	LeadFieldCheckbox    = "checkbox"
)

var LeadFieldKinds = []string{
	LeadFieldText, LeadFieldLongText, LeadFieldNumber, LeadFieldDate, LeadFieldEmail,
	LeadFieldPhone, LeadFieldLink, LeadFieldSelect, LeadFieldMultiSelect, LeadFieldCheckbox,
}

// LeadField is a property a team gives its own leads, such as a passport number or a preferred intake.
type LeadField struct {
	ID        int64             `json:"id"`
	TeamID    int64             `json:"team_id"`
	Name      string            `json:"name"`
	Kind      string            `json:"kind"`
	Options   db.JSON[[]string] `json:"options"`
	Creatable bool              `json:"creatable"`
	Required  bool              `json:"required"`
	Position  int64             `json:"position"`
	CreatedAt time.Time         `json:"created_at"`
	UpdatedAt time.Time         `json:"updated_at"`
}

// Key is where a lead keeps its value for the field.
func (f LeadField) Key() string {
	return "f" + strconv.FormatInt(f.ID, 10)
}

func (f LeadField) HasChoices() bool {
	return f.Kind == LeadFieldSelect || f.Kind == LeadFieldMultiSelect
}

// LeadStage is a phase a record lives in, such as Lead, Opportunity or Customer. Each has its own board.
type LeadStage struct {
	ID        int64      `json:"id"`
	TeamID    int64      `json:"team_id"`
	Name      string     `json:"name"`
	Position  int64      `json:"position"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
	Steps     []LeadStep `json:"steps" model:"has_many"`
}

// LeadStep is a column of a stage's board.
type LeadStep struct {
	ID          int64     `json:"id"`
	LeadStageID int64     `json:"lead_stage_id"`
	Name        string    `json:"name"`
	Color       string    `json:"color" db:",default"`
	Position    int64     `json:"position"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Lead struct {
	ID            int64                      `json:"id"`
	TeamID        int64                      `json:"team_id"`
	LeadStepID    int64                      `json:"lead_step_id"`
	OwnerID       *int64                     `json:"owner_id"`
	CreatedBy     *int64                     `json:"created_by"`
	Name          string                     `json:"name"`
	Company       string                     `json:"company"`
	Email         string                     `json:"email"`
	Phone         string                     `json:"phone"`
	Source        string                     `json:"source"`
	Value         int64                      `json:"value"`
	Priority      string                     `json:"priority"`
	ExpectedClose *date.Date                 `json:"expected_close"`
	NextFollowUp  *date.Date                 `json:"next_follow_up"`
	Notes         string                     `json:"notes"`
	Fields        db.JSON[map[string]string] `json:"fields"`
	CreatedAt     time.Time                  `json:"created_at"`
	UpdatedAt     time.Time                  `json:"updated_at"`
	Owner         *User                      `json:"owner,omitzero" model:"belongs_to"`
	Documents     []LeadDocument             `json:"documents" model:"has_many"`
}

type LeadDocument struct {
	ID        int64     `json:"id"`
	LeadID    int64     `json:"lead_id"`
	UserID    *int64    `json:"user_id"`
	Name      string    `json:"name"`
	Path      string    `json:"-"`
	Size      int64     `json:"size"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	User      *User     `json:"user,omitzero" model:"belongs_to"`
}

type LeadActivity struct {
	ID        int64     `json:"id"`
	LeadID    int64     `json:"lead_id"`
	UserID    *int64    `json:"user_id"`
	Kind      string    `json:"kind"`
	Detail    string    `json:"detail"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	User      *User     `json:"user,omitzero" model:"belongs_to"`
}
