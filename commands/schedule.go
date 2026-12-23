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
}
func SendTaskReminders(ctx context.Context) error {
	location, err := time.LoadLocation(services.From(ctx).NotificationTimezone)
	if err != nil {
		return err
	}
	return actions.SendTaskReminders(ctx, date.TodayIn(ctx, location))
}
