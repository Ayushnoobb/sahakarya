package mailpreviews

import (
	"encoding/base64"
	"net/http"
	"strings"

	"app/mails"
	"go.laravel.com/mail"
	"go.laravel.com/urls"
	"go.laravel.com/web"
)

func notices(r *web.Request) map[string]mail.Mailable {
	org, hr := "Fusionexis", urls.To(r, "/organizations/1/hr")
	scope := mails.Scope{Organization: org, Workspace: "Product Design"}
	return map[string]mail.Mailable{
		"welcome":                 mails.Welcome("Asha Karki", urls.To(r, "/dashboard")),
		"organization-created":    mails.OrganizationCreated(org, urls.To(r, "/organizations")),
		"organization-invitation": mails.OrganizationInvitation(org, "Asha Karki", "employee", "Product designer", urls.To(r, "/organization-invitations/preview")),
		"leave-requested":         mails.LeaveRequested(org, "Bikash Rai", "Annual leave", "2027-01-11", "2027-01-13", 3, hr),
		"leave-approved":          mails.LeaveDecided(org, "approved", "Annual leave", "2027-01-11", "2027-01-13", 3, "Asha Karki", hr),
		"leave-rejected":          mails.LeaveDecided(org, "rejected", "Annual leave", "2027-01-11", "2027-01-13", 3, "Asha Karki", hr),
		"payslip":                 mails.PayslipPublished(org, "2026-12", hr),
		"shift-published":         mails.ShiftPublished(org, "Morning", "2026-12-28", "05:00 – 13:00", hr),
		"shift-removed":           mails.ShiftRemoved(org, "Morning", "2026-12-28", "05:00 – 13:00", hr),
		"shift-reminder":          mails.ShiftReminder(org, "Morning", "2026-12-28", "05:00 – 13:00", hr),
		"document":                mails.DocumentPublished(org, "Employment contract", "contract", hr),
		"attendance-corrected":    mails.AttendanceCorrected(org, "Dec 26, 2026 09:00", "Dec 26, 2026 17:30", "Forgot to clock out", hr),
		"clock-out-reminder":      mails.ClockOutReminder(org, "Saturday, December 26 at 09:02", hr),
		"access-removed":          mails.AccessRemoved(org),
		"member-joined":           mails.MemberJoined(scope, "Bikash Rai", "bikash@example.com", urls.To(r, "/dashboard")),
		"pending-leave-digest":    mails.PendingLeaveDigest(org, []string{"Bikash Rai · Annual leave · 2027-01-11 to 2027-01-13", "Sita Gurung · Sick leave · 2027-01-05"}, hr),
		"unread-digest":           mails.UnreadDigest(7, []mails.ScopeRow{{Label: "#general", Value: "4 unread"}, {Label: "Direct message", Value: "3 unread"}}, urls.To(r, "/teams/1/chats/1")),
		"weekly-summary":          mails.WeeklySummary("Asha", 6, 1, 3, 4, urls.To(r, "/dashboard")),
	}
}

func Show(r *web.Request) *web.Response {
	scope := mails.Scope{Organization: "Fusionexis", Workspace: "Product Design"}
	var message mail.Mailable
	switch r.PathValue("mail") {
	case "team-invitation":
		message = mails.TeamInvitation{TeamName: scope.Workspace, InviterName: "Asha Karki", URL: urls.To(r, "/invitations/preview-token"), Scope: scope}
	case "task-assigned", "task-due":
		scope.Project, scope.Task = "Website relaunch", "Design the new hero section"
		note := mails.TaskNotification{Kind: "assigned", Title: "A task was assigned to you", Body: "Asha Karki assigned “Design the new hero section” to you.", URL: urls.To(r, "/teams/1/projects/1?task=1"), Scope: scope}
		if r.PathValue("mail") == "task-due" {
			note.Kind, note.Title, note.Body = "due", "Your task is due soon", "“Design the new hero section” is due on December 28, 2026."
		}
		message = note
	case "password-reset":
		message = mails.PasswordReset{Name: "Asha Karki", URL: urls.To(r, "/reset-password/preview-token?email=asha%40example.com"), Minutes: 60}
	default:
		notice, ok := notices(r)[r.PathValue("mail")]
		if !ok {
			return web.Abort(http.StatusNotFound)
		}
		message = notice
	}
	email, err := mail.Render(r, message)
	if err != nil {
		return web.Fail(err)
	}
	if r.URL.Query().Has("text") {
		return web.Text(email.Text)
	}
	// Browsers can't resolve the cid: URLs that mail clients use for inline images.
	html := email.HTML
	for _, attachment := range email.Attachments {
		if attachment.ContentID() == "" {
			continue
		}
		data, err := attachment.Read(r)
		if err != nil {
			return web.Fail(err)
		}
		html = strings.ReplaceAll(html, "cid:"+attachment.ContentID(),
			"data:"+attachment.ContentType()+";base64,"+base64.StdEncoding.EncodeToString(data))
	}
	return web.HTML(html)
}
