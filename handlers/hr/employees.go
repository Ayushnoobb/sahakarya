package hr

import (
	"context"
	"time"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

const (
	punctualityWindow = 90 * 24 * time.Hour
	lateGrace         = 5 * time.Minute
)

type shiftDay struct {
	WorkDate    string     `json:"work_date"`
	Shift       string     `json:"shift"`
	StartsAt    string     `json:"starts_at"`
	PunchedInAt *time.Time `json:"punched_in_at"`
	// on_time, late, absent, leave or upcoming
	Status      string `json:"status"`
	LateMinutes int    `json:"late_minutes"`
}

type weekValue struct {
	Week  string  `json:"week"`
	Value float64 `json:"value"`
}

type punctuality struct {
	Days        int         `json:"days"`
	Scheduled   int         `json:"scheduled"`
	OnTime      int         `json:"on_time"`
	Late        int         `json:"late"`
	Absent      int         `json:"absent"`
	OnLeave     int         `json:"on_leave"`
	AverageLate int         `json:"average_late"`
	DaysPunched int         `json:"days_punched"`
	Recent      []shiftDay  `json:"recent"`
	Hours       []weekValue `json:"hours"`
}

type performance struct {
	Open      int         `json:"open"`
	Overdue   int         `json:"overdue"`
	Completed int         `json:"completed"`
	Recent    int         `json:"recent"`
	Due       int         `json:"due"`
	DueOnTime int         `json:"due_on_time"`
	Weekly    []weekValue `json:"weekly" db:"-"`
}

// ShowEmployee is one person's HR profile: pay, contracts, punctuality and task delivery.
// Employees open their own and HR admins anyone's. Finance sees only the pay of others,
// and a supervisor sees everything but pay and contracts for the staff below them.
func ShowEmployee(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		member, err := model.FromRoute[models.OrganizationMember](r, "member")
		if err != nil {
			return web.Fail(err)
		}
		if !a.organization.HREnabled || member.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		full := a.admin || member.ID == a.member.ID
		supervises := false
		if !full {
			if supervises, err = reportsTo(r, member, a.member.ID); err != nil {
				return web.Fail(err)
			}
		}
		if !full && !supervises && !a.finance {
			return web.Abort(404)
		}
		sections := []string{}
		if full || supervises {
			sections = append(sections, "overview", "attendance")
		}
		if full || a.finance {
			sections = append(sections, "salary")
		}
		if full {
			sections = append(sections, "contracts")
		}
		user, err := model.Find[models.User](r, member.UserID)
		if err != nil {
			return web.Fail(err)
		}
		jurisdiction, err := payrollJurisdiction(r, a.organization, member.UserID)
		if err != nil {
			return web.Fail(err)
		}
		inertia.EncryptHistory(r)
		props := inertia.Props{
			"organization": a.organization, "manager": a.manager, "admin": a.admin, "finance": a.finance,
			"sections": sections, "salaries": []salarySummary{}, "documents": []models.HRDocument{},
			"punctuality": punctuality{Recent: []shiftDay{}, Hours: []weekValue{}}, "performance": performance{Weekly: []weekValue{}},
			"leave": []leaveDay{},
			"employee": map[string]any{
				"id": member.ID, "user_id": user.ID, "name": user.Name, "email": user.Email, "role": member.Role,
				"job_title": member.JobTitle, "active": member.Active, "joined_at": member.CreatedAt,
				"owner": user.ID == a.organization.OwnerID, "supervisor_id": member.SupervisorID,
			},
			"payrollRules": models.PayrollRulesFor(jurisdiction),
		}
		if props["colleagues"], err = hierarchyPeople(r, a.organization); err != nil {
			return web.Fail(err)
		}
		if full || a.finance {
			salaries, err := salarySummaries(r, a)
			if err != nil {
				return web.Fail(err)
			}
			own := salaries[:0]
			for _, salary := range salaries {
				if salary.MemberID == member.ID {
					own = append(own, salary)
				}
			}
			props["salaries"] = own
		}
		if full {
			documents := model.Query[models.HRDocument]().WhereEq("organization_id", a.organization.ID).WhereEq("member_id", member.ID)
			if !a.admin {
				documents = documents.WhereEq("published", true)
			}
			if props["documents"], err = documents.OrderByDesc("id").Get(r); err != nil {
				return web.Fail(err)
			}
		}
		if full || supervises {
			if props["punctuality"], err = memberPunctuality(r, member); err != nil {
				return web.Fail(err)
			}
			if props["performance"], err = memberPerformance(r, a.organization.ID, user.ID); err != nil {
				return web.Fail(err)
			}
			if props["leave"], err = memberLeave(r, member.ID); err != nil {
				return web.Fail(err)
			}
		}
		return inertia.Render("Organizations/Employee", props)
	})
}

type leaveDay struct {
	ID       int64  `json:"id"`
	Policy   string `json:"policy"`
	StartsOn string `json:"starts_on"`
	EndsOn   string `json:"ends_on"`
	Days     int    `json:"days"`
	Status   string `json:"status"`
}

func memberLeave(ctx context.Context, memberID int64) ([]leaveDay, error) {
	return db.Table("hr_leave_requests as r").Join("hr_leave_policies as p", "p.id", "=", "r.policy_id").
		WhereEq("r.member_id", memberID).OrderByDesc("r.starts_on").Limit(20).
		Select("r.id", "p.name as policy", "r.starts_on", "r.ends_on", "r.days", "r.status").Get[leaveDay](ctx)
}

// memberPunctuality compares the first punch of each rostered day with the shift start.
// Shift and punch times are both kept in UTC.
func memberPunctuality(ctx context.Context, member models.OrganizationMember) (punctuality, error) {
	now := date.Now(ctx).UTC()
	today, from := now.Format(time.DateOnly), now.Add(-punctualityWindow).Format(time.DateOnly)
	result := punctuality{Days: int(punctualityWindow.Hours() / 24), Recent: []shiftDay{}}

	rostered, err := db.Table("hr_roster_entries as e").Join("hr_shifts as s", "s.id", "=", "e.shift_id").
		WhereEq("e.member_id", member.ID).WhereEq("e.published", true).WhereBetween("e.work_date", from, today).
		Select("e.work_date", "s.name as shift", "s.starts_at").OrderByDesc("e.work_date").Get[shiftDay](ctx)
	if err != nil {
		return result, err
	}
	punches, err := model.Query[models.HRAttendanceEntry]().WhereEq("member_id", member.ID).
		Where("clocked_in_at", ">=", now.Add(-punctualityWindow)).OrderBy("clocked_in_at").Get(ctx)
	if err != nil {
		return result, err
	}
	first := map[string]time.Time{}
	for _, punch := range punches {
		day := punch.ClockedInAt.UTC().Format(time.DateOnly)
		if _, seen := first[day]; !seen {
			first[day] = punch.ClockedInAt.UTC()
		}
	}
	result.DaysPunched = len(first)
	if result.Hours, err = weeklyHours(ctx, now, punches); err != nil {
		return result, err
	}
	leave, err := model.Query[models.HRLeaveRequest]().WhereEq("member_id", member.ID).WhereEq("status", "approved").
		Where("starts_on", "<=", today).Where("ends_on", ">=", from).Get(ctx)
	if err != nil {
		return result, err
	}

	lateTotal := 0
	for _, day := range rostered {
		start, err := time.Parse(time.DateOnly+" 15:04", day.WorkDate+" "+day.StartsAt)
		if err != nil {
			return result, err
		}
		punch, punched := first[day.WorkDate]
		switch {
		case punched:
			day.PunchedInAt = &punch
			if late := punch.Sub(start); late > lateGrace {
				day.Status, day.LateMinutes = "late", int(late.Minutes())
				result.Late++
				lateTotal += day.LateMinutes
			} else {
				day.Status = "on_time"
				result.OnTime++
			}
		case onLeave(leave, day.WorkDate):
			day.Status = "leave"
			result.OnLeave++
		case day.WorkDate == today && now.Before(start.Add(lateGrace)):
			day.Status = "upcoming"
		default:
			day.Status = "absent"
			result.Absent++
		}
		if len(result.Recent) < 30 {
			result.Recent = append(result.Recent, day)
		}
	}
	result.Scheduled = result.OnTime + result.Late + result.Absent
	if result.Late > 0 {
		result.AverageLate = lateTotal / result.Late
	}
	return result, nil
}

func onLeave(requests []models.HRLeaveRequest, day string) bool {
	for _, request := range requests {
		if request.StartsOn <= day && day <= request.EndsOn {
			return true
		}
	}
	return false
}

const chartWeeks = 12

// recentWeeks lists the Mondays of the last twelve weeks, oldest first.
func recentWeeks(now time.Time) []weekValue {
	monday := now.AddDate(0, 0, -(int(now.Weekday())+6)%7)
	weeks := make([]weekValue, chartWeeks)
	for index := range weeks {
		weeks[index].Week = monday.AddDate(0, 0, -7*(chartWeeks-1-index)).Format(time.DateOnly)
	}
	return weeks
}

func weekOf(day time.Time) string {
	return day.AddDate(0, 0, -(int(day.Weekday())+6)%7).Format(time.DateOnly)
}

// weeklyHours totals finished punches per week, with finished breaks taken out.
func weeklyHours(ctx context.Context, now time.Time, punches []models.HRAttendanceEntry) ([]weekValue, error) {
	ids := make([]int64, 0, len(punches))
	for _, punch := range punches {
		ids = append(ids, punch.ID)
	}
	breaks, err := model.Query[models.HRAttendanceBreak]().WhereIn("entry_id", ids).WhereNotNull("ended_at").Get(ctx)
	if err != nil {
		return nil, err
	}
	rested := map[int64]time.Duration{}
	for _, pause := range breaks {
		rested[pause.EntryID] += pause.EndedAt.Sub(pause.StartedAt)
	}
	worked := map[string]time.Duration{}
	for _, punch := range punches {
		if punch.ClockedOutAt != nil {
			worked[weekOf(punch.ClockedInAt.UTC())] += punch.ClockedOutAt.Sub(punch.ClockedInAt) - rested[punch.ID]
		}
	}
	weeks := recentWeeks(now)
	for index, week := range weeks {
		weeks[index].Value = float64(int(worked[week.Week].Hours()*10)) / 10
	}
	return weeks, nil
}

// memberPerformance counts the tasks assigned to someone across the organization's
// branches. A task counts as delivered on the day it was last changed after completion.
func memberPerformance(ctx context.Context, orgID, userID int64) (performance, error) {
	today := date.Today(ctx)
	tasks := func() *db.Query {
		return db.Table("tasks as t").Join("projects as p", "p.id", "=", "t.project_id").Join("teams as b", "b.id", "=", "p.team_id").
			WhereEq("b.organization_id", orgID).WhereEq("t.assignee_id", userID)
	}
	result, err := tasks().
		SelectRaw("count(*) filter (where t.status <> 'completed') as open").
		SelectRaw("count(*) filter (where t.status <> 'completed' and t.due_date < ?) as overdue", today).
		SelectRaw("count(*) filter (where t.status = 'completed') as completed").
		SelectRaw("count(*) filter (where t.status = 'completed' and t.updated_at >= ?) as recent", today.AddDays(-30)).
		SelectRaw("count(*) filter (where t.status = 'completed' and t.due_date is not null) as due").
		SelectRaw("count(*) filter (where t.status = 'completed' and t.updated_at::date <= t.due_date) as due_on_time").
		First[performance](ctx)
	if err != nil {
		return result, err
	}
	now := date.Now(ctx).UTC()
	result.Weekly = recentWeeks(now)
	finished, err := tasks().WhereEq("t.status", "completed").Where("t.updated_at", ">=", now.AddDate(0, 0, -7*chartWeeks)).
		Pluck[time.Time](ctx, "t.updated_at")
	if err != nil {
		return result, err
	}
	for _, at := range finished {
		for index, week := range result.Weekly {
			if week.Week == weekOf(at.UTC()) {
				result.Weekly[index].Value++
			}
		}
	}
	return result, nil
}
