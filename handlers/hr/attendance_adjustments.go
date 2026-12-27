package hr

import (
	"context"
	"sort"
	"strings"
	"time"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type ProposedBreak struct {
	Start string `json:"start"`
	End   string `json:"end"`
}

func (f *ProposedBreak) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Start, rule.Required, rule.DateFormat(attendanceDateTime)),
		rule.Field(&f.End, rule.Required, rule.DateFormat(attendanceDateTime)),
	)
}

type NewAttendanceAdjustment struct {
	EntryID       int64           `json:"entry_id"`
	ClockIn       string          `json:"clock_in"`
	ClockOut      string          `json:"clock_out"`
	Reason        string          `json:"reason"`
	ReplaceBreaks string          `json:"replace_breaks"`
	Breaks        []ProposedBreak `json:"breaks"`
}

func (f *NewAttendanceAdjustment) Rules() validation.Rules {
	f.Reason = strings.TrimSpace(f.Reason)
	return validation.For(f,
		rule.Field(&f.ClockIn, rule.Required, rule.DateFormat(attendanceDateTime)),
		rule.Field(&f.ClockOut, rule.Required, rule.DateFormat(attendanceDateTime)),
		rule.Field(&f.Reason, rule.Required, rule.Max(255)),
		rule.Field(&f.ReplaceBreaks, rule.In("", "yes")),
		rule.Field(&f.Breaks, rule.Max(12)),
	)
}

func requestedBreaks(input []ProposedBreak, in, out time.Time) ([]models.AttendanceBreakTimes, error) {
	breaks := make([]models.AttendanceBreakTimes, 0, len(input))
	for _, proposed := range input {
		start, _ := time.Parse(attendanceDateTime, proposed.Start)
		end, _ := time.Parse(attendanceDateTime, proposed.End)
		if !end.After(start) || start.Before(in) || end.After(out) {
			return nil, invalid("breaks", "Each break must start and end within the proposed shift.")
		}
		breaks = append(breaks, models.AttendanceBreakTimes{StartedAt: start, EndedAt: end})
	}
	sort.Slice(breaks, func(i, j int) bool { return breaks[i].StartedAt.Before(breaks[j].StartedAt) })
	for i := 1; i < len(breaks); i++ {
		if breaks[i].StartedAt.Before(breaks[i-1].EndedAt) {
			return nil, invalid("breaks", "Proposed breaks cannot overlap.")
		}
	}
	return breaks, nil
}

func StoreAttendanceAdjustment(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if a.member.ID == 0 {
			return web.Abort(403)
		}
		input, err := r.Validate[NewAttendanceAdjustment]()
		if err != nil {
			return web.Fail(err)
		}
		correction := AttendanceCorrection{ClockIn: input.ClockIn, ClockOut: input.ClockOut, Reason: input.Reason}
		in, out, err := correction.times(r)
		if err != nil {
			return web.Fail(err)
		}
		replace := input.EntryID == 0 || input.ReplaceBreaks == "yes"
		if len(input.Breaks) > 0 && !replace {
			return web.Fail(invalid("breaks", "Select replace breaks to propose new break times."))
		}
		breaks, err := requestedBreaks(input.Breaks, in, out)
		if err != nil {
			return web.Fail(err)
		}
		proposal := models.HRAttendanceAdjustment{
			OrganizationID: a.organization.ID, MemberID: a.member.ID, ProposedIn: in, ProposedOut: out,
			ReplaceBreaks: replace, Reason: correction.Reason, Status: "pending",
		}
		proposal.ProposedBreaks.V = breaks
		if input.EntryID != 0 {
			entry, err := model.Find[models.HRAttendanceEntry](r, input.EntryID)
			if err != nil {
				return web.Fail(err)
			}
			if entry.OrganizationID != a.organization.ID || entry.MemberID != a.member.ID {
				return web.Abort(404)
			}
			proposal.EntryID = &entry.ID
		}
		return write(r, a, func(ctx context.Context) error {
			pending := model.Query[models.HRAttendanceAdjustment]().WhereEq("organization_id", a.organization.ID).
				WhereEq("member_id", a.member.ID).WhereEq("status", "pending")
			if proposal.EntryID != nil {
				entry, err := model.Find[models.HRAttendanceEntry](ctx, *proposal.EntryID)
				if err != nil {
					return err
				}
				proposal.EntryRevision = entry.Revision
				pending = pending.WhereEq("entry_id", entry.ID)
			} else {
				pending = pending.WhereNull("entry_id").Where("proposed_in", "<", out).Where("proposed_out", ">", in)
			}
			exists, err := pending.Exists(ctx)
			if err != nil {
				return err
			}
			if exists {
				return invalid("attendance_adjustment", "A request for this shift is already pending.")
			}
			return model.Create(ctx, &proposal)
		})
	})
}

type AttendanceDecision struct {
	Status string `json:"status"`
}

func (f *AttendanceDecision) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Status, rule.Required, rule.In("approved", "rejected", "withdrawn")))
}

func ReviewAttendanceAdjustment(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		adjustment, err := model.FromRoute[models.HRAttendanceAdjustment](r, "adjustment")
		if err != nil {
			return web.Fail(err)
		}
		own := a.member.ID != 0 && a.member.ID == adjustment.MemberID
		if adjustment.OrganizationID != a.organization.ID || (!own && !a.admin) {
			return web.Abort(404)
		}
		decision, err := r.Validate[AttendanceDecision]()
		if err != nil {
			return web.Fail(err)
		}
		if decision.Status == "withdrawn" {
			if !own {
				return web.Abort(403)
			}
		} else if !a.admin || own {
			return web.Abort(403)
		}
		return write(r, a, func(ctx context.Context) error {
			current, err := model.Find[models.HRAttendanceAdjustment](ctx, adjustment.ID)
			if err != nil {
				return err
			}
			if current.Status != "pending" {
				return invalid("attendance_adjustment", "This request has already been reviewed.")
			}
			if decision.Status == "approved" {
				entry := models.HRAttendanceEntry{OrganizationID: a.organization.ID, MemberID: current.MemberID}
				if current.EntryID != nil {
					entry, err = model.Find[models.HRAttendanceEntry](ctx, *current.EntryID)
					if err != nil {
						return err
					}
					if entry.Revision != current.EntryRevision {
						return invalid("attendance_adjustment", "The punches or breaks changed. Ask the employee to submit an updated request.")
					}
				}
				if err := applyAttendanceCorrection(ctx, a, &entry, &current); err != nil {
					return err
				}
				current.EntryID = &entry.ID
			}
			now := date.Now(ctx).UTC()
			current.Status, current.ReviewedAt, current.ReviewedBy = decision.Status, &now, &a.userID
			return model.Save(ctx, &current)
		})
	})
}
