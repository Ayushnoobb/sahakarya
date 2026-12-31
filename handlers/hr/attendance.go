package hr

import (
	"context"
	"strings"
	"time"

	"app/actions"
	"app/mails"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func ClockIn(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		return writePunch(r, a, func(ctx context.Context) error {
			_, err := openAttendance(ctx, a)
			if err == nil {
				return invalid("attendance", "You are already clocked in.")
			}
			if !db.IsNotFound(err) {
				return err
			}
			return model.Create(ctx, &models.HRAttendanceEntry{
				OrganizationID: a.organization.ID, MemberID: a.member.ID, ClockedInAt: date.Now(ctx).UTC(),
			})
		})
	})
}

const attendanceDateTime = "2006-01-02T15:04"

type AttendanceCorrection struct {
	ClockIn  string `json:"clock_in"`
	ClockOut string `json:"clock_out"`
	Reason   string `json:"reason"`
}

func (f *AttendanceCorrection) Rules() validation.Rules {
	f.Reason = strings.TrimSpace(f.Reason)
	return validation.For(f,
		rule.Field(&f.ClockIn, rule.Required, rule.DateFormat(attendanceDateTime)),
		rule.Field(&f.ClockOut, rule.Required, rule.DateFormat(attendanceDateTime)),
		rule.Field(&f.Reason, rule.Required, rule.Max(255)),
	)
}

func (f AttendanceCorrection) times(ctx context.Context) (time.Time, time.Time, error) {
	in, _ := time.Parse(attendanceDateTime, f.ClockIn)
	out, _ := time.Parse(attendanceDateTime, f.ClockOut)
	if !out.After(in) || out.After(date.Now(ctx)) {
		return in, out, invalid("clock_out", "Punch-out must follow punch-in and cannot be in the future.")
	}
	return in, out, nil
}

func CorrectAttendance(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		entry, err := model.FromRoute[models.HRAttendanceEntry](r, "entry")
		if err != nil {
			return web.Fail(err)
		}
		if entry.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		input, err := r.Validate[AttendanceCorrection]()
		if err != nil {
			return web.Fail(err)
		}
		in, out, err := input.times(r)
		if err != nil {
			return web.Fail(err)
		}
		return write(r, a, func(ctx context.Context) error {
			current, err := model.Find[models.HRAttendanceEntry](ctx, entry.ID)
			if err != nil {
				return err
			}
			proposal := models.HRAttendanceAdjustment{ProposedIn: in, ProposedOut: out, Reason: input.Reason}
			return applyAttendanceCorrection(ctx, a, &current, &proposal)
		})
	})
}

func applyAttendanceCorrection(ctx context.Context, a access, entry *models.HRAttendanceEntry, proposal *models.HRAttendanceAdjustment) error {
	in, out := proposal.ProposedIn, proposal.ProposedOut
	overlap, err := model.Query[models.HRAttendanceEntry]().WhereEq("organization_id", a.organization.ID).
		WhereEq("member_id", entry.MemberID).Where("id", "!=", entry.ID).Where("clocked_in_at", "<", out).
		WhereGroup(func(group *model.Builder[models.HRAttendanceEntry]) *model.Builder[models.HRAttendanceEntry] {
			return group.WhereNull("clocked_out_at").OrWhere("clocked_out_at", ">", in)
		}).Exists(ctx)
	if err != nil {
		return err
	}
	if overlap {
		return invalid("clock_in", "The proposed times overlap another attendance entry.")
	}

	if entry.ID == 0 {
		entry.ClockedInAt, entry.ClockedOutAt = in, &out
		if err := model.Create(ctx, entry); err != nil {
			return err
		}
	} else {
		breaks, err := attendanceBreaks(ctx, entry.ID)
		if err != nil {
			return err
		}
		if proposal.ReplaceBreaks {
			proposal.PreviousBreaks.V = breaks
			if _, err := model.Query[models.HRAttendanceBreak]().WhereEq("entry_id", entry.ID).Delete(ctx); err != nil {
				return err
			}
		} else {
			for _, item := range breaks {
				if item.EndedAt == nil || item.StartedAt.Before(in) || item.EndedAt.After(out) {
					return invalid("clock_out", "The corrected shift must contain all recorded breaks. End or replace any open breaks.")
				}
			}
		}
		if err := model.Create(ctx, &models.HRAttendanceCorrection{
			OrganizationID: a.organization.ID, EntryID: entry.ID, CorrectedBy: &a.userID,
			PreviousClockIn: entry.ClockedInAt, PreviousClockOut: entry.ClockedOutAt,
			CorrectedClockIn: in, CorrectedClockOut: out, Reason: proposal.Reason,
		}); err != nil {
			return err
		}
		entry.ClockedInAt, entry.ClockedOutAt = in, &out
		entry.Revision++
		if err := model.Save(ctx, entry); err != nil {
			return err
		}
	}
	for _, item := range proposal.ProposedBreaks.V {
		if err := model.Create(ctx, &models.HRAttendanceBreak{
			EntryID: entry.ID, StartedAt: item.StartedAt, EndedAt: &item.EndedAt,
		}); err != nil {
			return err
		}
	}

	if entry.MemberID == a.member.ID {
		return nil
	}
	const shown = "Jan 2, 2006 15:04"
	notice := mails.AttendanceCorrected(a.organization.Name, in.Format(shown), out.Format(shown), proposal.Reason, actions.HRLink(ctx, a.organization.ID))
	return actions.MailOrganizationMember(ctx, entry.MemberID, notice)
}

func attendanceBreaks(ctx context.Context, entryID int64) ([]models.HRAttendanceBreak, error) {
	return model.Query[models.HRAttendanceBreak]().WhereEq("entry_id", entryID).OrderBy("started_at").Get(ctx)
}

func ClockOut(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		return writePunch(r, a, func(ctx context.Context) error {
			entry, err := openAttendance(ctx, a)
			if db.IsNotFound(err) {
				return invalid("attendance", "You are not clocked in.")
			}
			if err != nil {
				return err
			}
			_, err = openBreak(ctx, entry.ID)
			if err == nil {
				return invalid("attendance", "End your break before punching out.")
			}
			if !db.IsNotFound(err) {
				return err
			}
			now := date.Now(ctx).UTC()
			entry.ClockedOutAt = &now
			entry.Revision++
			return model.Save(ctx, &entry)
		})
	})
}

func openAttendance(ctx context.Context, a access) (models.HRAttendanceEntry, error) {
	entry, err := model.Query[models.HRAttendanceEntry]().WhereEq("organization_id", a.organization.ID).
		WhereEq("member_id", a.member.ID).WhereNull("clocked_out_at").First(ctx)
	if err != nil {
		return entry, err
	}
	now := date.Now(ctx).UTC()
	cutoff := entry.ClockedInAt.Add(24 * time.Hour)
	roster, rosterErr := model.Query[models.HRRosterEntry]().WhereEq("organization_id", a.organization.ID).
		WhereEq("member_id", a.member.ID).WhereEq("work_date", entry.ClockedInAt.UTC().Format(time.DateOnly)).First(ctx)
	if rosterErr == nil {
		shift, shiftErr := model.Find[models.HRShift](ctx, roster.ShiftID)
		if shiftErr != nil {
			return entry, shiftErr
		}
		_, shiftEnd, shiftErr := shiftWindow(roster.WorkDate, shift)
		if shiftErr != nil {
			return entry, shiftErr
		}
		cutoff = shiftEnd.UTC()
	} else if db.IsNotFound(rosterErr) {
		member, memberErr := model.Find[models.OrganizationMember](ctx, a.member.ID)
		if memberErr != nil {
			return entry, memberErr
		}
		if member.DefaultShiftID != nil {
			shift, shiftErr := model.Find[models.HRShift](ctx, *member.DefaultShiftID)
			if shiftErr != nil {
				return entry, shiftErr
			}
			_, shiftEnd, shiftErr := shiftWindow(entry.ClockedInAt.UTC().Format(time.DateOnly), shift)
			if shiftErr != nil {
				return entry, shiftErr
			}
			cutoff = shiftEnd.UTC()
		}
	} else {
		return entry, rosterErr
	}
	if !now.Before(cutoff) {
		entry.ClockedOutAt = &cutoff
		entry.Revision++
		if err := model.Save(ctx, &entry); err != nil {
			return entry, err
		}
		return entry, &db.NotFoundError{Table: "hr_attendance_entries"}
	}
	return entry, nil
}
