package models

import "time"

const (
	OrganizationHRAdmin  = "hr_admin"
	OrganizationEmployee = "employee"
	OrganizationAdmin    = "admin"
	OrganizationFinance  = "finance"
)

var OrganizationRoles = []string{OrganizationEmployee, OrganizationHRAdmin, OrganizationAdmin, OrganizationFinance}

func OrganizationRoleLabel(role string) string {
	switch role {
	case OrganizationHRAdmin:
		return "HR admin"
	case OrganizationAdmin:
		return "Admin"
	case OrganizationFinance:
		return "Finance"
	}
	return "Employee"
}

type OrganizationInvitation struct {
	ID             int64
	OrganizationID int64
	Email          string
	Role           string
	JobTitle       string
	TokenHash      string `json:"-"`
	ExpiresAt      time.Time
	AcceptedAt     *time.Time
	CreatedAt      time.Time
	UpdatedAt      time.Time
}

type OrganizationMember struct {
	ID             int64     `json:"id"`
	OrganizationID int64     `json:"organization_id"`
	UserID         int64     `json:"user_id"`
	Role           string    `json:"role"`
	JobTitle       string    `json:"job_title"`
	Active         bool      `json:"active"`
	SupervisorID   *int64    `json:"supervisor_id"`
	DefaultShiftID *int64    `json:"default_shift_id" db:"default_shift_id"`
	User           *User     `json:"-" model:"belongs_to"`
	CreatedAt      time.Time `json:"-"`
	UpdatedAt      time.Time `json:"-"`
}

// ManagesPeople is true for admins, who invite people and set roles like the owner does.
func (m OrganizationMember) ManagesPeople() bool {
	return m.Active && m.Role == OrganizationAdmin
}

func (m OrganizationMember) ManagesHR() bool {
	return m.Active && (m.Role == OrganizationHRAdmin || m.Role == OrganizationAdmin)
}

// ManagesPay covers salaries, payroll, payments, loans and reimbursements.
func (m OrganizationMember) ManagesPay() bool {
	return m.ManagesHR() || (m.Active && m.Role == OrganizationFinance)
}

type HRShift struct {
	ID             int64     `json:"id"`
	OrganizationID int64     `json:"-"`
	Name           string    `json:"name"`
	StartsAt       string    `json:"starts_at"`
	EndsAt         string    `json:"ends_at"`
	CreatedAt      time.Time `json:"-"`
	UpdatedAt      time.Time `json:"-"`
}

type HRRosterEntry struct {
	ID             int64     `json:"id"`
	OrganizationID int64     `json:"-"`
	MemberID       int64     `json:"member_id"`
	ShiftID        int64     `json:"shift_id"`
	WorkDate       string    `json:"work_date"`
	Published      bool      `json:"published"`
	CreatedAt      time.Time `json:"-"`
	UpdatedAt      time.Time `json:"-"`
}

type HRAttendanceEntry struct {
	ID             int64      `json:"id"`
	OrganizationID int64      `json:"-"`
	MemberID       int64      `json:"member_id"`
	ClockedInAt    time.Time  `json:"clocked_in_at"`
	ClockedOutAt   *time.Time `json:"clocked_out_at"`
	Revision       int        `json:"-"`
	CreatedAt      time.Time  `json:"-"`
	UpdatedAt      time.Time  `json:"-"`
}

type HRAttendanceCorrection struct {
	ID                int64
	OrganizationID    int64
	EntryID           int64
	CorrectedBy       *int64
	PreviousClockIn   time.Time
	PreviousClockOut  *time.Time
	CorrectedClockIn  time.Time
	CorrectedClockOut time.Time
	Reason            string
	CreatedAt         time.Time
	UpdatedAt         time.Time
}

type HRLeavePolicy struct {
	ID              int64     `json:"id"`
	OrganizationID  int64     `json:"-"`
	Name            string    `json:"name"`
	Year            int       `json:"year"`
	Allowance       int       `json:"allowance"`
	CarryoverLimit  int       `json:"carryover_limit"`
	AllowancePeriod string    `json:"allowance_period"`
	DeductExcess    bool      `json:"deduct_excess"`
	CreatedAt       time.Time `json:"-"`
	UpdatedAt       time.Time `json:"-"`
}

type HRLeaveRequest struct {
	ID             int64     `json:"id"`
	OrganizationID int64     `json:"-"`
	MemberID       int64     `json:"member_id"`
	PolicyID       int64     `json:"policy_id"`
	StartsOn       string    `json:"starts_on"`
	EndsOn         string    `json:"ends_on"`
	Days           int       `json:"days"`
	Status         string    `json:"status"`
	ReviewedBy     *int64    `json:"-"`
	CreatedAt      time.Time `json:"-"`
	UpdatedAt      time.Time `json:"-"`
}

type HRDocument struct {
	ID             int64     `json:"id"`
	OrganizationID int64     `json:"-"`
	MemberID       int64     `json:"member_id"`
	Kind           string    `json:"kind"`
	Title          string    `json:"title"`
	Period         string    `json:"period"`
	Path           string    `json:"-"`
	Published      bool      `json:"published"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"-"`
}
