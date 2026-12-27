package mails

import (
	"fmt"
	"time"

	"go.laravel.com/mail"
)

// Notice is the shared shape of the app's transactional emails: a headline,
// a few sentences, a details panel and one button. Kind identifies which
// event produced it.
type Notice struct {
	Kind, Label, Title string
	Lines              []string
	Details            []ScopeRow
	Action, URL        string
	Footnote           string
}

func (m Notice) Build() mail.Message {
	return branded(mail.Message{Subject: m.Title, View: "mails.notice", Data: m})
}

func details(rows ...ScopeRow) []ScopeRow {
	var kept []ScopeRow
	for _, row := range rows {
		if row.Value != "" {
			kept = append(kept, row)
		}
	}
	return kept
}

func longDate(day string) string {
	parsed, err := time.Parse(time.DateOnly, day)
	if err != nil {
		return day
	}
	return parsed.Format("Monday, January 2, 2006")
}

func dateRange(from, to string) string {
	if from == to {
		return longDate(from)
	}
	return longDate(from) + " – " + longDate(to)
}

func plural(count int, singular, plural string) string {
	if count == 1 {
		return fmt.Sprintf("1 %s", singular)
	}
	return fmt.Sprintf("%d %s", count, plural)
}

const hrFootnote = "You’re receiving this because you’re a member of this organization on Sahakarya."

func Welcome(name, url string) Notice {
	return Notice{
		Kind: "welcome", Label: "Welcome", Title: "Welcome to Sahakarya, " + name,
		Lines: []string{
			"Your account is ready. Sahakarya keeps your team’s projects, tasks and conversations in one shared workspace.",
			"Create a workspace for your team, or join one with a link or code from a teammate.",
		},
		Action: "Open Sahakarya", URL: url,
		Footnote: "You’re receiving this because an account was created with this email address.",
	}
}

func OrganizationCreated(organization, url string) Notice {
	return Notice{
		Kind: "organization.created", Label: "Organization created", Title: organization + " is ready",
		Lines: []string{
			"Your organization has been created and you’re its owner.",
			"Next, add workspaces for your teams, and turn on HR to manage people, shifts, leave and payroll.",
		},
		Details: details(ScopeRow{"Organization", organization}),
		Action:  "Open organization", URL: url,
		Footnote: "You’re receiving this because you created this organization.",
	}
}

func OrganizationInvitation(organization, inviter, role, jobTitle, url string) Notice {
	if role == "hr_admin" {
		role = "HR admin"
	} else {
		role = "Employee"
	}
	return Notice{
		Kind: "organization.invitation", Label: "Invitation", Title: "You’re invited to join " + organization,
		Lines: []string{
			inviter + " invited you to join " + organization + " on Sahakarya.",
			"Sign in with this email address, or create an account first, then open the link to accept.",
		},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Role", role}, ScopeRow{"Job title", jobTitle}),
		Action:  "Accept invitation", URL: url,
		Footnote: "This invitation expires in seven days. If you weren’t expecting it, you can ignore this email.",
	}
}

func LeaveRequested(organization, employee, policy, from, to string, days int, url string) Notice {
	return Notice{
		Kind: "leave.requested", Label: "Leave request", Title: employee + " requested leave",
		Lines:   []string{employee + " requested " + plural(days, "day", "days") + " of " + policy + " and is waiting for a decision."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Employee", employee}, ScopeRow{"Leave type", policy}, ScopeRow{"Dates", dateRange(from, to)}, ScopeRow{"Days", fmt.Sprint(days)}),
		Action:  "Review request", URL: url,
		Footnote: "You’re receiving this because you manage HR for this organization.",
	}
}

func LeaveDecided(organization, status, policy, from, to string, days int, reviewer, url string) Notice {
	title, line := "Your leave was approved", reviewer+" approved your request. Enjoy your time off."
	switch status {
	case "rejected":
		title, line = "Your leave request was declined", reviewer+" declined your request. The days are back in your balance."
	case "cancelled":
		title, line = "Your leave was cancelled", reviewer+" cancelled this leave. The days are back in your balance."
	}
	return Notice{
		Kind: "leave." + status, Label: "Leave " + status, Title: title,
		Lines:   []string{line},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Leave type", policy}, ScopeRow{"Dates", dateRange(from, to)}, ScopeRow{"Days", fmt.Sprint(days)}),
		Action:  "View leave", URL: url, Footnote: hrFootnote,
	}
}

func payMonth(period string) string {
	parsed, err := time.Parse("2006-01", period)
	if err != nil {
		return period
	}
	return parsed.Format("January 2006")
}

func PayslipPublished(organization, period, url string) Notice {
	return Notice{
		Kind: "payslip.published", Label: "Payslip", Title: "Your " + payMonth(period) + " payslip is ready",
		Lines:   []string{"Your payslip has been published. For your privacy the amounts aren’t included in this email — sign in to view or download it."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Pay month", payMonth(period)}),
		Action:  "View payslip", URL: url, Footnote: hrFootnote,
	}
}

func ShiftPublished(organization, shift, day, hours, url string) Notice {
	return Notice{
		Kind: "shift.published", Label: "Roster", Title: "You’re rostered on " + longDate(day),
		Lines:   []string{"A shift has been published for you."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Shift", shift}, ScopeRow{"Date", longDate(day)}, ScopeRow{"Hours", hours}),
		Action:  "View roster", URL: url, Footnote: hrFootnote,
	}
}

func ShiftRemoved(organization, shift, day, hours, url string) Notice {
	return Notice{
		Kind: "shift.removed", Label: "Roster change", Title: "Your shift on " + longDate(day) + " was removed",
		Lines:   []string{"A shift that was published for you has been taken off the roster. You’re no longer expected to work it."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Shift", shift}, ScopeRow{"Date", longDate(day)}, ScopeRow{"Hours", hours}),
		Action:  "View roster", URL: url, Footnote: hrFootnote,
	}
}

func ShiftReminder(organization, shift, day, hours, url string) Notice {
	return Notice{
		Kind: "shift.reminder", Label: "Shift tomorrow", Title: "You’re working tomorrow",
		Lines:   []string{"A reminder that you have a shift tomorrow."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Shift", shift}, ScopeRow{"Date", longDate(day)}, ScopeRow{"Hours", hours}),
		Action:  "View roster", URL: url, Footnote: hrFootnote,
	}
}

func DocumentPublished(organization, title, kind, url string) Notice {
	if kind == "payslip" {
		kind = "Payslip"
	} else {
		kind = "Contract"
	}
	return Notice{
		Kind: "document.published", Label: "Document", Title: "A new document is available",
		Lines:   []string{"“" + title + "” has been shared with you. Sign in to view or download it."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Document", title}, ScopeRow{"Type", kind}),
		Action:  "View documents", URL: url, Footnote: hrFootnote,
	}
}

func AttendanceCorrected(organization, clockIn, clockOut, reason, url string) Notice {
	return Notice{
		Kind: "attendance.corrected", Label: "Attendance", Title: "Your attendance record was corrected",
		Lines:   []string{"An HR admin changed one of your attendance entries. If this doesn’t look right, reply to your HR team."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Clock in", clockIn}, ScopeRow{"Clock out", clockOut}, ScopeRow{"Reason", reason}),
		Action:  "View attendance", URL: url, Footnote: hrFootnote,
	}
}

func ClockOutReminder(organization, since, url string) Notice {
	return Notice{
		Kind: "attendance.open", Label: "Attendance", Title: "Did you forget to clock out?",
		Lines:   []string{"You’re still clocked in. Clock out now, or ask an HR admin to correct the entry if you’ve already finished."},
		Details: details(ScopeRow{"Organization", organization}, ScopeRow{"Clocked in", since}),
		Action:  "Clock out", URL: url, Footnote: hrFootnote,
	}
}

func AccessRemoved(organization string) Notice {
	return Notice{
		Kind: "organization.access-removed", Label: "Access removed", Title: "Your access to " + organization + " was removed",
		Lines: []string{
			"The owner of " + organization + " removed your access to its HR workspace on Sahakarya.",
			"Your Sahakarya account and your other workspaces aren’t affected. If you think this is a mistake, contact the organization’s owner.",
		},
		Details:  details(ScopeRow{"Organization", organization}),
		Footnote: "You’re receiving this because you were a member of this organization.",
	}
}

func MemberJoined(scope Scope, member, email, url string) Notice {
	return Notice{
		Kind: "workspace.member-joined", Label: "New member", Title: member + " joined " + scope.Workspace,
		Lines:   []string{member + " is now a member of " + scope.Workspace + " and can see its projects, tasks and channels."},
		Details: details(ScopeRow{"Organization", scope.Organization}, ScopeRow{"Workspace", scope.Workspace}, ScopeRow{"Member", member}, ScopeRow{"Email", email}),
		Action:  "View people", URL: url,
		Footnote: "You’re receiving this because you own this workspace.",
	}
}

func PendingLeaveDigest(organization string, requests []string, url string) Notice {
	lines := []string{plural(len(requests), "leave request is", "leave requests are") + " waiting for a decision in " + organization + "."}
	return Notice{
		Kind: "leave.pending-digest", Label: "Leave requests", Title: plural(len(requests), "leave request needs", "leave requests need") + " a decision",
		Lines: append(lines, requests...), Details: details(ScopeRow{"Organization", organization}),
		Action: "Review requests", URL: url,
		Footnote: "You’re receiving this because you manage HR for this organization.",
	}
}

const digestFootnote = "You can turn digest emails off under Email preferences on your profile."

func UnreadDigest(count int, rooms []ScopeRow, url string) Notice {
	return Notice{
		Kind: "chat.unread-digest", Label: "Unread messages", Title: "You have " + plural(count, "unread message", "unread messages"),
		Lines:   []string{"Here’s what you missed in your conversations over the last day."},
		Details: rooms, Action: "Open conversations", URL: url, Footnote: digestFootnote,
	}
}

func WeeklySummary(name string, open, overdue, dueThisWeek, completed int, url string) Notice {
	return Notice{
		Kind: "tasks.weekly-summary", Label: "Weekly summary", Title: "Your week on Sahakarya",
		Lines: []string{"Hi " + name + ", here’s where your tasks stand at the start of the week."},
		Details: []ScopeRow{
			{"Open tasks", fmt.Sprint(open)}, {"Due this week", fmt.Sprint(dueThisWeek)},
			{"Overdue", fmt.Sprint(overdue)}, {"Completed last week", fmt.Sprint(completed)},
		},
		Action: "Open Sahakarya", URL: url, Footnote: digestFootnote,
	}
}
