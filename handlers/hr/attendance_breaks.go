package hr

import (
	"context"

	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

func StartBreak(r *web.Request) *web.Response {
	return changeBreak(r, false)
}

func EndBreak(r *web.Request) *web.Response {
	return changeBreak(r, true)
}

func changeBreak(r *web.Request, ending bool) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		return writePunch(r, a, func(ctx context.Context) error {
			entry, err := openAttendance(ctx, a)
			if db.IsNotFound(err) {
				return invalid("attendance", "Punch in before recording a break.")
			}
			if err != nil {
				return err
			}
			active, err := openBreak(ctx, entry.ID)
			if err != nil && !db.IsNotFound(err) {
				return err
			}

			now := date.Now(ctx).UTC()
			if ending {
				if active.ID == 0 {
					return invalid("attendance", "There is no open break to end.")
				}
				if !now.After(active.StartedAt) {
					return invalid("attendance", "The break end must follow its start.")
				}
				active.EndedAt = &now
				err = model.Save(ctx, &active)
			} else {
				if active.ID != 0 {
					return invalid("attendance", "End the current break before starting another.")
				}
				err = model.Create(ctx, &models.HRAttendanceBreak{EntryID: entry.ID, StartedAt: now})
			}
			if err != nil {
				return err
			}
			entry.Revision++
			return model.Save(ctx, &entry)
		})
	})
}

func openBreak(ctx context.Context, entryID int64) (models.HRAttendanceBreak, error) {
	return model.Query[models.HRAttendanceBreak]().WhereEq("entry_id", entryID).WhereNull("ended_at").First(ctx)
}
