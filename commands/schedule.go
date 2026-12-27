package commands

import (
	"app/actions"
	"app/services"
	"context"
	"go.laravel.com/date"
	"go.laravel.com/schedule"
	"time"
)

func Schedule(ctx context.Context, s *schedule.Schedule) {
	s.Command("inspire").Hourly()
	s.Call("tasks:due-reminders", SendTaskReminders).EveryFifteenMinutes()
	s.Call("mail:unread-digest", SendUnreadDigests).Hourly().When(localHour(8))
	s.Call("mail:pending-leave-digest", SendPendingLeaveDigests).Hourly().Weekdays().When(localHour(9))
	s.Call("mail:weekly-summary", SendWeeklySummaries).Hourly().When(localWeeklyHour(time.Monday, 8))
	s.Call("mail:shift-reminders", SendShiftReminders).Hourly().When(localHour(18))
	s.Call("mail:clock-out-reminders", SendClockOutReminders).Hourly().When(localHour(21))
}

func notificationLocation(ctx context.Context) (*time.Location, error) {
	return time.LoadLocation(services.From(ctx).NotificationTimezone)
}

// The scheduler runs in UTC, so local send times are matched hour by hour.
func localHour(hour int) func(context.Context) (bool, error) {
	return func(ctx context.Context) (bool, error) {
		location, err := notificationLocation(ctx)
		return err == nil && date.Now(ctx).In(location).Hour() == hour, err
	}
}

func localWeeklyHour(day time.Weekday, hour int) func(context.Context) (bool, error) {
	return func(ctx context.Context) (bool, error) {
		location, err := notificationLocation(ctx)
		now := date.Now(ctx).In(location)
		return err == nil && now.Weekday() == day && now.Hour() == hour, err
	}
}

func SendTaskReminders(ctx context.Context) error {
	location, err := notificationLocation(ctx)
	if err != nil {
		return err
	}
	return actions.SendTaskReminders(ctx, date.TodayIn(ctx, location))
}

func SendUnreadDigests(ctx context.Context) error { return actions.SendUnreadDigests(ctx) }

func SendPendingLeaveDigests(ctx context.Context) error { return actions.SendPendingLeaveDigests(ctx) }

func SendWeeklySummaries(ctx context.Context) error {
	location, err := notificationLocation(ctx)
	if err != nil {
		return err
	}
	return actions.SendWeeklySummaries(ctx, date.TodayIn(ctx, location))
}

func SendShiftReminders(ctx context.Context) error {
	location, err := notificationLocation(ctx)
	if err != nil {
		return err
	}
	return actions.SendShiftReminders(ctx, date.TodayIn(ctx, location).AddDays(1))
}

func SendClockOutReminders(ctx context.Context) error {
	location, err := notificationLocation(ctx)
	if err != nil {
		return err
	}
	return actions.SendClockOutReminders(ctx, location)
}
