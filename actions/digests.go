package actions

import (
	"context"
	"fmt"
	"time"

	"app/mails"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/urls"
)

func hrOrganizations(ctx context.Context) (map[int64]models.Organization, error) {
	organizations, err := model.Query[models.Organization]().WhereEq("hr_enabled", true).Get(ctx)
	byID := make(map[int64]models.Organization, len(organizations))
	for _, organization := range organizations {
		byID[organization.ID] = organization
	}
	return byID, err
}

func SendShiftReminders(ctx context.Context, tomorrow date.Date) error {
	organizations, err := hrOrganizations(ctx)
	if err != nil {
		return err
	}
	entries, err := model.Query[models.HRRosterEntry]().WhereEq("published", true).WhereEq("work_date", tomorrow.String()).OrderBy("id").Get(ctx)
	if err != nil {
		return err
	}
	for _, entry := range entries {
		organization, ok := organizations[entry.OrganizationID]
		if !ok {
			continue
		}
		shift, err := model.Find[models.HRShift](ctx, entry.ShiftID)
		if err != nil {
			return err
		}
		notice := mails.ShiftReminder(organization.Name, shift.Name, entry.WorkDate, shift.StartsAt+" – "+shift.EndsAt, HRLink(ctx, organization.ID))
		if err := mailActiveMember(ctx, entry.MemberID, notice); err != nil {
			return err
		}
	}
	return nil
}

func SendClockOutReminders(ctx context.Context, location *time.Location) error {
	organizations, err := hrOrganizations(ctx)
	if err != nil {
		return err
	}
	entries, err := model.Query[models.HRAttendanceEntry]().WhereNull("clocked_out_at").
		Where("clocked_in_at", "<", date.Now(ctx).Add(-10*time.Hour)).OrderBy("id").Get(ctx)
	if err != nil {
		return err
	}
	for _, entry := range entries {
		organization, ok := organizations[entry.OrganizationID]
		if !ok {
			continue
		}
		since := entry.ClockedInAt.In(location).Format("Monday, January 2 at 15:04")
		if err := mailActiveMember(ctx, entry.MemberID, mails.ClockOutReminder(organization.Name, since, HRLink(ctx, organization.ID))); err != nil {
			return err
		}
	}
	return nil
}

func mailActiveMember(ctx context.Context, memberID int64, notice mails.Notice) error {
	member, err := model.Query[models.OrganizationMember]().WhereEq("id", memberID).WhereEq("active", true).With("user").First(ctx)
	if db.IsNotFound(err) {
		return nil
	}
	if err != nil {
		return err
	}
	return MailUser(ctx, *member.User, notice)
}

func SendPendingLeaveDigests(ctx context.Context) error {
	organizations, err := hrOrganizations(ctx)
	if err != nil {
		return err
	}
	rows, err := db.Table("hr_leave_requests as l").
		Join("organization_members as m", "m.id", "=", "l.member_id").
		Join("users as u", "u.id", "=", "m.user_id").
		Join("hr_leave_policies as p", "p.id", "=", "l.policy_id").
		WhereEq("l.status", "pending").
		Select("l.organization_id", "u.name as employee", "p.name as policy", "l.starts_on", "l.ends_on").
		OrderBy("l.organization_id").OrderBy("l.starts_on").OrderBy("l.id").
		Get[struct {
		OrganizationID                     int64
		Employee, Policy, StartsOn, EndsOn string
	}](ctx)
	if err != nil {
		return err
	}
	pending := map[int64][]string{}
	var order []int64
	for _, row := range rows {
		if _, ok := pending[row.OrganizationID]; !ok {
			order = append(order, row.OrganizationID)
		}
		dates := row.StartsOn
		if row.EndsOn != row.StartsOn {
			dates += " to " + row.EndsOn
		}
		pending[row.OrganizationID] = append(pending[row.OrganizationID], fmt.Sprintf("%s · %s · %s", row.Employee, row.Policy, dates))
	}
	for _, id := range order {
		organization, ok := organizations[id]
		if !ok {
			continue
		}
		notice := mails.PendingLeaveDigest(organization.Name, pending[id], HRLink(ctx, id))
		if err := MailOrganizationAdmins(ctx, organization, 0, notice); err != nil {
			return err
		}
	}
	return nil
}

// SendUnreadDigests only writes to people who received something new in the
// last day, so a conversation left unread is not repeated every morning.
func SendUnreadDigests(ctx context.Context) error {
	rows, err := db.Table("chat_participants as p").
		Join("chat_messages as m", "m.chat_room_id", "=", "p.chat_room_id").
		Join("chat_rooms as r", "r.id", "=", "p.chat_room_id").
		Join("users as u", "u.id", "=", "p.user_id").
		WhereColumn("m.id", ">", "p.last_read_message_id").
		WhereColumn("m.user_id", "!=", "p.user_id").
		WhereEq("u.digest_emails", true).
		Select("p.user_id", "r.id as room_id", "r.team_id", "r.name", "r.kind").
		SelectRaw("count(*) as unread").
		SelectRaw("max(m.created_at) as latest").
		GroupBy("p.user_id", "r.id", "r.team_id", "r.name", "r.kind").
		OrderBy("p.user_id").OrderBy("r.id").
		Get[struct {
		UserID, RoomID, TeamID int64
		Name, Kind             string
		Unread                 int
		Latest                 time.Time
	}](ctx)
	if err != nil {
		return err
	}
	type digest struct {
		rooms  []mails.ScopeRow
		total  int
		url    string
		recent bool
	}
	digests := map[int64]*digest{}
	var order []int64
	since := date.Now(ctx).Add(-24 * time.Hour)
	for _, row := range rows {
		entry := digests[row.UserID]
		if entry == nil {
			entry = &digest{url: urls.To(ctx, fmt.Sprintf("/teams/%d/chats/%d", row.TeamID, row.RoomID))}
			digests[row.UserID] = entry
			order = append(order, row.UserID)
		}
		label := "#" + row.Name
		if row.Kind == "direct" {
			label = "Direct message"
		}
		entry.rooms = append(entry.rooms, mails.ScopeRow{Label: label, Value: fmt.Sprintf("%d unread", row.Unread)})
		entry.total += row.Unread
		entry.recent = entry.recent || row.Latest.After(since)
	}
	for _, userID := range order {
		entry := digests[userID]
		if !entry.recent {
			continue
		}
		user, err := model.Find[models.User](ctx, userID)
		if err != nil {
			return err
		}
		if err := MailUser(ctx, user, mails.UnreadDigest(entry.total, entry.rooms, entry.url)); err != nil {
			return err
		}
	}
	return nil
}

func SendWeeklySummaries(ctx context.Context, today date.Date) error {
	weekEnd, weekAgo := today.AddDays(6).String(), date.Now(ctx).Add(-7*24*time.Hour)
	rows, err := db.Table("tasks as t").
		Join("users as u", "u.id", "=", "t.assignee_id").
		Join("projects as p", "p.id", "=", "t.project_id").
		Join("team_memberships as tm", "tm.team_id", "=", "p.team_id").
		WhereColumn("tm.user_id", "=", "u.id").
		WhereEq("u.digest_emails", true).
		Select("u.id", "u.name", "u.email").
		SelectRaw("count(*) filter (where t.status != 'completed') as open").
		SelectRaw("count(*) filter (where t.status != 'completed' and t.due_date < ?) as overdue", today.String()).
		SelectRaw("count(*) filter (where t.status != 'completed' and t.due_date >= ? and t.due_date <= ?) as due_this_week", today.String(), weekEnd).
		SelectRaw("count(*) filter (where t.status = 'completed' and t.updated_at >= ?) as completed", weekAgo).
		GroupBy("u.id", "u.name", "u.email").OrderBy("u.id").
		Get[struct {
		ID                                    int64
		Name, Email                           string
		Open, Overdue, DueThisWeek, Completed int
	}](ctx)
	if err != nil {
		return err
	}
	for _, row := range rows {
		if row.Open == 0 && row.Completed == 0 {
			continue
		}
		notice := mails.WeeklySummary(row.Name, row.Open, row.Overdue, row.DueThisWeek, row.Completed, urls.To(ctx, "/dashboard"))
		if err := MailUser(ctx, models.User{Name: row.Name, Email: row.Email}, notice); err != nil {
			return err
		}
	}
	return nil
}
