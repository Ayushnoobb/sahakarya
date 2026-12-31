package hr

import (
	"context"
	"strings"
	"time"

	"app/actions"
	"app/mails"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewShift struct {
	Name     string `json:"name"`
	StartsAt string `json:"starts_at"`
	EndsAt   string `json:"ends_at"`
}

func (f *NewShift) Rules() validation.Rules {
	f.Name = strings.TrimSpace(f.Name)
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
		rule.Field(&f.StartsAt, rule.Required, rule.DateFormat("15:04")),
		rule.Field(&f.EndsAt, rule.Required, rule.DateFormat("15:04")),
	)
}

func StoreShift(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[NewShift]()
		if err != nil {
			return web.Fail(err)
		}
		if input.StartsAt == input.EndsAt {
			return web.Fail(invalid("ends_at", "Start and end times must differ."))
		}
		return write(r, a, func(ctx context.Context) error {
			exists, err := model.Query[models.HRShift]().WhereEq("organization_id", a.organization.ID).WhereEq("name", input.Name).Exists(ctx)
			if err != nil {
				return err
			}
			if exists {
				return invalid("name", "A shift with this name already exists.")
			}
			return model.Create(ctx, &models.HRShift{OrganizationID: a.organization.ID, Name: input.Name, StartsAt: input.StartsAt, EndsAt: input.EndsAt})
		})
	})
}

type NewRosterEntry struct {
	MemberID int64  `json:"member_id"`
	ShiftID  int64  `json:"shift_id"`
	WorkDate string `json:"work_date"`
}

type EmployeeShiftAssignment struct {
	MemberID int64  `json:"member_id"`
	ShiftID  *int64 `json:"shift_id"`
}

func (f *EmployeeShiftAssignment) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Required, rule.Min(1)),
	)
}

func AssignEmployeeShift(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[EmployeeShiftAssignment]()
		if err != nil {
			return web.Fail(err)
		}
		return write(r, a, func(ctx context.Context) error {
			member, err := findMember(ctx, a.organization.ID, input.MemberID)
			if err != nil {
				return err
			}
			if input.ShiftID != nil {
				if _, err := model.Query[models.HRShift]().WhereEq("organization_id", a.organization.ID).WhereEq("id", *input.ShiftID).First(ctx); err != nil {
					return invalid("shift_id", "Choose a shift in this organization.")
				}
			}
			member.DefaultShiftID = input.ShiftID
			return model.Save(ctx, &member)
		})
	})
}

func (f *NewRosterEntry) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Required, rule.Min(1)),
		rule.Field(&f.ShiftID, rule.Required, rule.Min(1)),
		rule.Field(&f.WorkDate, rule.Required, rule.DateFormat(time.DateOnly)),
	)
}

func StoreRosterEntry(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[NewRosterEntry]()
		if err != nil {
			return web.Fail(err)
		}
		return write(r, a, func(ctx context.Context) error {
			orgID := a.organization.ID
			if _, err := findMember(ctx, orgID, input.MemberID); err != nil {
				return err
			}
			shift, err := model.Query[models.HRShift]().WhereEq("organization_id", orgID).WhereEq("id", input.ShiftID).First(ctx)
			if db.IsNotFound(err) {
				return invalid("shift_id", "Choose a shift in this organization.")
			}
			if err != nil {
				return err
			}
			entry, err := model.Query[models.HRRosterEntry]().WhereEq("organization_id", orgID).WhereEq("member_id", input.MemberID).
				WhereEq("work_date", input.WorkDate).First(ctx)
			if db.IsNotFound(err) {
				return model.Create(ctx, &models.HRRosterEntry{
					OrganizationID: orgID, MemberID: input.MemberID, ShiftID: shift.ID, WorkDate: input.WorkDate,
				})
			}
			if err != nil {
				return err
			}
			entry.ShiftID = shift.ID
			entry.Published = false
			return model.Save(ctx, &entry)
		})
	})
}

func PublishRosterEntry(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		entry, err := model.FromRoute[models.HRRosterEntry](r, "entry")
		if err != nil {
			return web.Fail(err)
		}
		if entry.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		return write(r, a, func(ctx context.Context) error {
			fresh, err := model.Find[models.HRRosterEntry](ctx, entry.ID)
			if err != nil {
				return err
			}
			if err := checkRosterConflicts(ctx, fresh); err != nil {
				return err
			}
			wasPublished := fresh.Published
			fresh.Published = true
			if err := model.Save(ctx, &fresh); err != nil || wasPublished {
				return err
			}
			shift, err := model.Find[models.HRShift](ctx, fresh.ShiftID)
			if err != nil {
				return err
			}
			notice := mails.ShiftPublished(a.organization.Name, shift.Name, fresh.WorkDate, shift.StartsAt+" – "+shift.EndsAt, actions.HRLink(ctx, a.organization.ID))
			return actions.MailOrganizationMember(ctx, fresh.MemberID, notice)
		})
	})
}

func DeleteRosterEntry(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		entry, err := model.FromRoute[models.HRRosterEntry](r, "entry")
		if err != nil {
			return web.Fail(err)
		}
		if entry.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		return write(r, a, func(ctx context.Context) error {
			if err := model.Delete(ctx, &entry); err != nil || !entry.Published {
				return err
			}
			shift, err := model.Find[models.HRShift](ctx, entry.ShiftID)
			if err != nil {
				return err
			}
			notice := mails.ShiftRemoved(a.organization.Name, shift.Name, entry.WorkDate, shift.StartsAt+" – "+shift.EndsAt, actions.HRLink(ctx, a.organization.ID))
			return actions.MailOrganizationMember(ctx, entry.MemberID, notice)
		})
	})
}

func checkRosterConflicts(ctx context.Context, entry models.HRRosterEntry) error {
	shift, err := model.Find[models.HRShift](ctx, entry.ShiftID)
	if err != nil {
		return err
	}
	start, end, err := shiftWindow(entry.WorkDate, shift)
	if err != nil {
		return err
	}
	firstDay := start.Format(time.DateOnly)
	lastDay := end.Add(-time.Minute).Format(time.DateOnly)
	onLeave, err := model.Query[models.HRLeaveRequest]().WhereEq("organization_id", entry.OrganizationID).
		WhereEq("member_id", entry.MemberID).WhereEq("status", "approved").
		Where("starts_on", "<=", lastDay).Where("ends_on", ">=", firstDay).Exists(ctx)
	if err != nil {
		return err
	}
	if onLeave {
		return invalid("roster", "This shift overlaps approved leave.")
	}

	neighbors, err := model.Query[models.HRRosterEntry]().WhereEq("organization_id", entry.OrganizationID).
		WhereEq("member_id", entry.MemberID).WhereEq("published", true).
		Where("id", "!=", entry.ID).
		Where("work_date", ">=", start.AddDate(0, 0, -1).Format(time.DateOnly)).
		Where("work_date", "<=", start.AddDate(0, 0, 1).Format(time.DateOnly)).Get(ctx)
	if err != nil {
		return err
	}
	for _, neighbor := range neighbors {
		other, err := model.Find[models.HRShift](ctx, neighbor.ShiftID)
		if err != nil {
			return err
		}
		otherStart, otherEnd, err := shiftWindow(neighbor.WorkDate, other)
		if err != nil {
			return err
		}
		if start.Before(otherEnd) && end.After(otherStart) {
			return invalid("roster", "This shift overlaps another published shift.")
		}
	}
	return nil
}

func shiftWindow(day string, shift models.HRShift) (time.Time, time.Time, error) {
	const layout = "2006-01-02 15:04"
	start, err := time.Parse(layout, day+" "+shift.StartsAt)
	if err != nil {
		return start, time.Time{}, err
	}
	end, err := time.Parse(layout, day+" "+shift.EndsAt)
	if !end.After(start) {
		end = end.AddDate(0, 0, 1)
	}
	return start, end, err
}
