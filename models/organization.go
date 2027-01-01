package models

import (
	"time"

	"go.laravel.com/db"
)

type Organization struct {
	CalendarMode         string             `json:"calendar_mode" db:",default"`
	PayrollJurisdiction  string             `json:"payroll_jurisdiction" db:",default"`
	ID                   int64              `json:"id"`
	Name                 string             `json:"name"`
	OwnerID              int64              `json:"owner_id"`
	HREnabled            bool               `json:"hr_enabled"`
	RestrictAttendanceIP bool               `json:"restrict_attendance_ip"`
	AttendanceNetworks   *db.JSON[[]string] `json:"-"`
	PlanID               *int64             `json:"plan_id"`
	PlanExpiresAt        *time.Time         `json:"plan_expires_at"`
	PlanNote             string             `json:"-" db:",default"`
	SuspendedAt          *time.Time         `json:"suspended_at"`
	SuspendedReason      string             `json:"-" db:",default"`
	CreatedAt            time.Time          `json:"created_at"`
	UpdatedAt            time.Time          `json:"updated_at"`
}

func (o Organization) AttendanceIPRanges() []string {
	if o.AttendanceNetworks == nil {
		return nil
	}
	return o.AttendanceNetworks.V
}
