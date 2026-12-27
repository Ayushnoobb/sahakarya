package hr

import (
	"time"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

type DayShift struct {
	Name     string `json:"name"`
	StartsAt string `json:"starts_at"`
	EndsAt   string `json:"ends_at"`
	WorkDate string `json:"work_date"`
	Today    bool   `json:"today"`
}

type DayLeave struct {
	Policy    string `json:"policy"`
	Remaining int    `json:"remaining"`
	Pending   int    `json:"pending"`
}

type DayTeam struct {
	ClockedIn          int `json:"clocked_in"`
	LeaveRequests      int `json:"leave_requests"`
	AttendanceRequests int `json:"attendance_requests"`
}

type Day struct {
	OrganizationID   int64      `json:"organization_id"`
	OrganizationName string     `json:"organization_name"`
	JobTitle         string     `json:"job_title"`
	Employee         bool       `json:"employee"`
	ClockedInAt      *time.Time `json:"clocked_in_at"`
	OnBreak          bool       `json:"on_break"`
	CanPunch         bool       `json:"can_punch"`
	Shift            *DayShift  `json:"shift"`
	Leave            []DayLeave `json:"leave"`
	Team             *DayTeam   `json:"team"`
}

// MyDay summarizes the signed-in person's HR records for the organization that
// owns the team. It is nil when the team has no HR or the person is not part of it.
func MyDay(r *web.Request, team models.Team) (*Day, error) {
	if team.OrganizationID == nil {
		return nil, nil
	}
	org, err := model.Find[models.Organization](r, *team.OrganizationID)
	if db.IsNotFound(err) || (err == nil && !org.HREnabled) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	userID := models.CurrentUser(r).ID
	a := access{organization: org, userID: userID, owner: org.OwnerID == userID}
	a.member, err = model.Query[models.OrganizationMember]().WhereEq("organization_id", org.ID).
		WhereEq("user_id", userID).WhereEq("active", true).First(r)
	if err != nil && !db.IsNotFound(err) {
		return nil, err
	}
	if !a.owner && a.member.ID == 0 {
		return nil, nil
	}
	a.admin = a.owner || a.member.Role == models.OrganizationHRAdmin

	day := &Day{
		OrganizationID: org.ID, OrganizationName: org.Name, JobTitle: a.member.JobTitle, Employee: a.member.ID != 0,
		CanPunch: !org.RestrictAttendanceIP || allowedAttendanceIP(r.IP(), org.AttendanceIPRanges()),
	}
	if day.Employee {
		if err := day.loadOwnRecords(r, a); err != nil {
			return nil, err
		}
	}
	if a.admin {
		if day.Team, err = teamDay(r, org.ID); err != nil {
			return nil, err
		}
	}
	return day, nil
}

func (d *Day) loadOwnRecords(r *web.Request, a access) error {
	open, err := openAttendance(r, a)
	if err != nil && !db.IsNotFound(err) {
		return err
	}
	if open.ID != 0 {
		d.ClockedInAt = &open.ClockedInAt
		_, err := openBreak(r, open.ID)
		if err != nil && !db.IsNotFound(err) {
			return err
		}
		d.OnBreak = err == nil
	}

	today := date.Now(r).Format(time.DateOnly)
	entry, err := model.Query[models.HRRosterEntry]().WhereEq("member_id", a.member.ID).WhereEq("published", true).
		Where("work_date", ">=", today).OrderBy("work_date").OrderBy("id").First(r)
	if err != nil && !db.IsNotFound(err) {
		return err
	}
	if entry.ID != 0 {
		shift, err := model.Find[models.HRShift](r, entry.ShiftID)
		if err != nil {
			return err
		}
		d.Shift = &DayShift{
			Name: shift.Name, StartsAt: shift.StartsAt, EndsAt: shift.EndsAt,
			WorkDate: entry.WorkDate, Today: entry.WorkDate == today,
		}
	}

	policies, err := model.Query[models.HRLeavePolicy]().WhereEq("organization_id", a.organization.ID).
		WhereEq("year", date.Now(r).Year()).OrderBy("name").Get(r)
	if err != nil {
		return err
	}
	balances, err := leaveBalances(r, a.member.ID, policies)
	if err != nil {
		return err
	}
	names := make(map[int64]string, len(policies))
	for _, policy := range policies {
		names[policy.ID] = policy.Name
	}
	d.Leave = make([]DayLeave, 0, len(balances))
	for _, entry := range balances {
		d.Leave = append(d.Leave, DayLeave{Policy: names[entry.PolicyID], Remaining: entry.Remaining, Pending: entry.Pending})
	}
	return nil
}

func teamDay(r *web.Request, orgID int64) (*DayTeam, error) {
	var team DayTeam
	var err error
	if team.ClockedIn, err = db.Table("hr_attendance_entries").WhereEq("organization_id", orgID).WhereNull("clocked_out_at").Count(r); err != nil {
		return nil, err
	}
	if team.LeaveRequests, err = db.Table("hr_leave_requests").WhereEq("organization_id", orgID).WhereEq("status", "pending").Count(r); err != nil {
		return nil, err
	}
	if team.AttendanceRequests, err = db.Table("hr_attendance_adjustments").WhereEq("organization_id", orgID).WhereEq("status", "pending").Count(r); err != nil {
		return nil, err
	}
	return &team, nil
}

type CalendarShift struct {
	WorkDate string `json:"work_date"`
	Name     string `json:"name"`
	StartsAt string `json:"starts_at"`
	EndsAt   string `json:"ends_at"`
}

type CalendarLeave struct {
	StartsOn string `json:"starts_on"`
	EndsOn   string `json:"ends_on"`
	Policy   string `json:"policy"`
}

// MyCalendar returns the signed-in person's published shifts and approved leave
// between two dates, or nothing when the team's organization doesn't apply to them.
func MyCalendar(r *web.Request, team models.Team, from, to string) ([]CalendarShift, []CalendarLeave, error) {
	shifts, leave := []CalendarShift{}, []CalendarLeave{}
	day, err := MyDay(r, team)
	if err != nil || day == nil || !day.Employee {
		return shifts, leave, err
	}
	member, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", day.OrganizationID).
		WhereEq("user_id", models.CurrentUser(r).ID).First(r)
	if err != nil {
		return nil, nil, err
	}
	shifts, err = db.Table("hr_roster_entries as e").Join("hr_shifts as s", "s.id", "=", "e.shift_id").
		WhereEq("e.member_id", member.ID).WhereEq("e.published", true).WhereBetween("e.work_date", from, to).
		Select("e.work_date", "s.name", "s.starts_at", "s.ends_at").OrderBy("e.work_date").Get[CalendarShift](r)
	if err != nil {
		return nil, nil, err
	}
	leave, err = db.Table("hr_leave_requests as l").Join("hr_leave_policies as p", "p.id", "=", "l.policy_id").
		WhereEq("l.member_id", member.ID).WhereEq("l.status", "approved").
		Where("l.starts_on", "<=", to).Where("l.ends_on", ">=", from).
		Select("l.starts_on", "l.ends_on", "p.name as policy").OrderBy("l.starts_on").Get[CalendarLeave](r)
	return shifts, leave, err
}
