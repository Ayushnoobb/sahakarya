package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/head"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/calendar"
	"app/handlers/calendarpreferences"
	"app/handlers/chatchannels"
	"app/handlers/chatfiles"
	"app/handlers/chatmessages"
	"app/handlers/chatreads"
	"app/handlers/chats"
	"app/handlers/contactmessages"
	"app/handlers/currentteams"
	"app/handlers/dashboard"
	"app/handlers/directchats"
	"app/handlers/emailpreferences"
	"app/handlers/features"
	"app/handlers/home"
	"app/handlers/hr"
	"app/handlers/invitationacceptances"
	"app/handlers/leaddocuments"
	"app/handlers/leadfieldorder"
	"app/handlers/leadfields"
	"app/handlers/leadmoves"
	"app/handlers/leadnotes"
	"app/handlers/leads"
	"app/handlers/leadstageorder"
	"app/handlers/leadstages"
	"app/handlers/leadstagesteps"
	"app/handlers/leadsteporder"
	"app/handlers/legal"
	"app/handlers/mailpreviews"
	"app/handlers/memberroles"
	"app/handlers/mytasks"
	"app/handlers/notificationreads"
	"app/handlers/notifications"
	"app/handlers/organizationbranches"
	"app/handlers/organizations"
	"app/handlers/overview"
	"app/handlers/passwordresetlinks"
	"app/handlers/passwordresets"
	"app/handlers/platformadmin"
	"app/handlers/profiles"
	"app/handlers/projectcategories"
	"app/handlers/projectorder"
	"app/handlers/projects"
	"app/handlers/projecttasks"
	"app/handlers/registrations"
	"app/handlers/robots"
	"app/handlers/search"
	"app/handlers/sessions"
	"app/handlers/sitemap"
	"app/handlers/taskcategories"
	"app/handlers/taskcomments"
	"app/handlers/taskfiles"
	"app/handlers/taskimages"
	"app/handlers/teaminvitations"
	"app/handlers/teamjoins"
	"app/handlers/teammemberships"
	"app/handlers/teams"
	"app/handlers/transactionoverview"
	"app/handlers/transactions"
	"app/handlers/transactionstatus"
	"app/handlers/welcome"
	"app/internal/planaccess"
	"app/internal/teamaccess"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/robots.txt", robots.Show)
	route.Get("/sitemap.xml", sitemap.Show)
	indexed := head.Head{Robots: "index, follow"}
	route.WithHead(indexed).Group(func(route *routing.Router) {
		route.Get("/", home.Show).Name("home").WithHead(head.Head{
			Title: "Sahakarya · Tasks, chat and HR in one workspace", TitleTemplate: "%s",
			Description: "Sahakarya is one workspace for project boards, team chat and an HR desk for attendance, leave and payroll. Plan work, talk and run people ops together.",
		})
		route.Get("/features", features.Index).Name("features").WithHead(head.Head{
			Title:       "Features: task boards, team chat, HR and payroll",
			Description: "Everything Sahakarya does: kanban boards and task lists, channels and direct messages, a shared calendar, attendance, shifts, leave, payroll, leads and expense tracking.",
		})
		route.Get("/contact", contactmessages.Create).Name("contact").WithHead(head.Head{
			Title:       "Contact",
			Description: "Ask a question, request a walkthrough or report a problem. Write to the Sahakarya team and we will reply by email.",
		})
		route.Get("/legal/{document}", legal.Show).Name("legal.show").
			Where("document", routing.In("privacy", "terms", "cookies"))
	})
	route.Post("/contact", contactmessages.Store).Middleware(middleware.ThrottlePerMinute(5))
	route.Get("/login", welcome.Show).Name("login").Middleware(auth.RedirectIfAuthenticated{})
	route.Post("/login", sessions.Store).Middleware(auth.RedirectIfAuthenticated{}, middleware.ThrottlePerMinute(5))
	route.Get("/dashboard", dashboard.Show).Name("dashboard").Middleware(auth.Authenticate{}, planaccess.Guard{})

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/forgot-password", passwordresetlinks.Create).Name("password.request")
		route.Post("/forgot-password", passwordresetlinks.Store).Middleware(middleware.ThrottlePerMinute(5))
		route.Get("/reset-password/{token}", passwordresets.Create).Name("password.reset")
		route.Post("/reset-password", passwordresets.Store).Middleware(middleware.ThrottlePerMinute(5))
	})

	route.Post("/register", registrations.Store).Middleware(auth.RedirectIfAuthenticated{}, middleware.ThrottlePerMinute(5))
	route.Get("/invitations/{token}", teaminvitations.Show).Name("invitations.show").Middleware(middleware.ThrottlePerMinute(30))
	route.Get("/join/{code}", teamjoins.Show).Name("team-joins.show").Middleware(middleware.ThrottlePerMinute(30))
	route.Middleware(auth.Authenticate{}, planaccess.Guard{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy)
		route.Get("/notifications", notifications.Index)
		route.Put("/notifications/{notification}", notifications.Update)
		route.Post("/notification-reads", notificationreads.Store)
		route.Get("/teams/{team}/chats", chats.Index)
		route.Post("/teams/{team}/chats/{room}/read", chatreads.Store)
		route.Get("/teams/{team}/chats/{room}", chats.Show).Name("chats.show")
		route.Get("/teams/{team}/chats/{room}/messages", chatmessages.Index)
		route.Post("/teams/{team}/chats/{room}/messages", chatmessages.Store).Middleware(middleware.ThrottlePerMinute(120))
		route.Post("/teams/{team}/direct-messages", directchats.Store).Middleware(middleware.ThrottlePerMinute(30))
		route.Get("/profile", profiles.Show).Name("profile.show")
		route.Put("/profile/email-preferences", emailpreferences.Update)
		route.Put("/profile", profiles.Update).Middleware(middleware.ThrottlePerMinute(20))
		route.Put("/profile/password", profiles.UpdatePassword).Middleware(middleware.ThrottlePerMinute(5))
		route.Get("/teams/{team}/overview", overview.Show).Name("overview.show")
		route.Get("/my-tasks", mytasks.Index).Name("my-tasks.index")
		route.Get("/teams/{team}/calendar", calendar.Show).Name("calendar.show")
		route.Patch("/teams/{team}/calendar-preference", calendarpreferences.UpdateTeam)
		route.Get("/teams/{team}/search", search.Index).Middleware(middleware.ThrottlePerMinute(120))
		route.Get("/teams/{team}/chats/{room}/messages/{message}/file", chatfiles.Show)
		route.Get("/teams/{team}/projects/{project}/tasks/{task}/activity", taskcomments.Index)
		route.Get("/teams/{team}/projects/{project}/tasks/{task}/files/{file}", taskfiles.Show)
		route.Put("/teams/{team}/members/{member}/role", memberroles.Update)
		route.Get("/teams/{team}/projects", projects.Index).Name("projects.index")
		route.Get("/teams/{team}/projects/{project}", projecttasks.Index).Name("projects.show")
		route.Get("/teams/{team}/projects/{project}/tasks/{task}/images/{image}", taskimages.Show)
		route.Middleware(teamaccess.Branch{}).Group(func(route *routing.Router) {
			route.Get("/teams/{team}/transactions", transactions.Index).Name("transactions.index")
			route.Get("/teams/{team}/transaction-overview", transactionoverview.Show).Name("transaction-overview.show")
			route.Get("/teams/{team}/leads", leads.Index).Name("leads.index")
			route.Get("/teams/{team}/leads/{lead}", leads.Show).Name("leads.show")
			route.Get("/teams/{team}/lead-stages/{stage}", leadstages.Show).Name("lead-stages.show")
			route.Get("/teams/{team}/leads/{lead}/documents/{document}", leaddocuments.Show)
			route.Get("/teams/{team}/lead-fields", leadfields.Index).Name("lead-fields.index")
		})
		route.Middleware(teamaccess.Contributor{}).Group(func(route *routing.Router) {
			route.Middleware(teamaccess.Branch{}).Group(func(route *routing.Router) {
				route.Post("/teams/{team}/transactions", transactions.Store).Middleware(middleware.ThrottlePerMinute(120))
				route.Put("/teams/{team}/transactions/{transaction}", transactions.Update)
				route.Delete("/teams/{team}/transactions/{transaction}", transactions.Destroy)
				route.Put("/teams/{team}/transactions/{transaction}/status", transactionstatus.Update)
				route.Post("/teams/{team}/leads", leads.Store).Middleware(middleware.ThrottlePerMinute(60))
				route.Put("/teams/{team}/leads/{lead}", leads.Update)
				route.Delete("/teams/{team}/leads/{lead}", leads.Destroy)
				route.Put("/teams/{team}/leads/{lead}/stage", leadmoves.Update)
				route.Post("/teams/{team}/leads/{lead}/documents", leaddocuments.Store).Middleware(middleware.ThrottlePerMinute(30))
				route.Delete("/teams/{team}/leads/{lead}/documents/{document}", leaddocuments.Destroy)
				route.Post("/teams/{team}/leads/{lead}/notes", leadnotes.Store).Middleware(middleware.ThrottlePerMinute(60))
				route.Post("/teams/{team}/lead-fields", leadfields.Store)
				route.Put("/teams/{team}/lead-fields/{field}", leadfields.Update)
				route.Delete("/teams/{team}/lead-fields/{field}", leadfields.Destroy)
				route.Put("/teams/{team}/lead-field-order", leadfieldorder.Update)
				route.Post("/teams/{team}/lead-stages", leadstages.Store)
				route.Put("/teams/{team}/lead-stages/{stage}", leadstages.Update)
				route.Delete("/teams/{team}/lead-stages/{stage}", leadstages.Destroy)
				route.Put("/teams/{team}/lead-stage-order", leadstageorder.Update)
				route.Put("/teams/{team}/lead-stages/{stage}/step-order", leadsteporder.Update)
				route.Post("/teams/{team}/lead-stages/{stage}/steps", leadstagesteps.Store)
				route.Put("/teams/{team}/lead-stages/{stage}/steps/{step}", leadstagesteps.Update)
				route.Delete("/teams/{team}/lead-stages/{stage}/steps/{step}", leadstagesteps.Destroy)
			})
			route.Post("/teams/{team}/channels", chatchannels.Store).Middleware(middleware.ThrottlePerMinute(20))
			route.Post("/teams/{team}/projects", projects.Store).Middleware(middleware.ThrottlePerMinute(20))
			route.Put("/teams/{team}/projects/{project}/order", projectorder.Update)
			route.Post("/teams/{team}/projects/{project}/tasks", projecttasks.Store)
			route.Post("/teams/{team}/projects/{project}/categories", projectcategories.Store)
			route.Put("/teams/{team}/projects/{project}/categories/{category}", projectcategories.Update)
			route.Delete("/teams/{team}/projects/{project}/categories/{category}", projectcategories.Destroy)
			route.Put("/teams/{team}/projects/{project}/tasks/{task}/category", taskcategories.Update)
			route.Put("/teams/{team}/projects/{project}/tasks/{task}", projecttasks.Update)
			route.Delete("/teams/{team}/projects/{project}/tasks/{task}", projecttasks.Destroy)
			route.Post("/teams/{team}/projects/{project}/tasks/{task}/comments", taskcomments.Store).Middleware(middleware.ThrottlePerMinute(60))
			route.Delete("/teams/{team}/projects/{project}/tasks/{task}/comments/{comment}", taskcomments.Destroy)
			route.Post("/teams/{team}/projects/{project}/tasks/{task}/files", taskfiles.Store).Middleware(middleware.ThrottlePerMinute(30))
			route.Delete("/teams/{team}/projects/{project}/tasks/{task}/files/{file}", taskfiles.Destroy)
		})
		route.Get("/teams/new", teams.Create)
		route.Get("/organizations", organizations.Index).Name("organizations.index")
		route.Patch("/organizations/{organization}/calendar-preference", calendarpreferences.UpdateOrganization)
		route.Post("/organizations", organizations.Store).Middleware(middleware.ThrottlePerMinute(10))
		route.Post("/organizations/{organization}/branches", organizationbranches.Store).Middleware(middleware.ThrottlePerMinute(10))
		route.Get("/organizations/{organization}/hr", hr.Show)
		route.Get("/organizations/{organization}/hr/schedule", hr.ShowSchedule)
		route.Patch("/organizations/{organization}/hr/settings", hr.UpdateSettings)
		route.Get("/platform-admin", platformadmin.Dashboard).Name("platform-admin.dashboard")
		route.Get("/platform-admin/organizations", platformadmin.Organizations).Name("platform-admin.organizations")
		route.Get("/platform-admin/organizations/{organization}", platformadmin.Organization).Name("platform-admin.organization")
		route.Patch("/platform-admin/organizations/{organization}/payroll-jurisdiction", platformadmin.UpdatePayrollJurisdiction)
		route.Put("/platform-admin/organizations/{organization}/plan", platformadmin.UpdateOrganizationPlan)
		route.Put("/platform-admin/organizations/{organization}/suspension", platformadmin.SuspendOrganization)
		route.Delete("/platform-admin/organizations/{organization}/suspension", platformadmin.ReactivateOrganization)
		route.Delete("/platform-admin/organizations/{organization}", platformadmin.DestroyOrganization)
		route.Get("/platform-admin/individuals", platformadmin.Individuals).Name("platform-admin.individuals")
		route.Get("/platform-admin/users", platformadmin.Users).Name("platform-admin.users")
		route.Get("/platform-admin/users/{user}", platformadmin.User).Name("platform-admin.user")
		route.Put("/platform-admin/users/{user}/plan", platformadmin.UpdateUserPlan)
		route.Put("/platform-admin/users/{user}/suspension", platformadmin.SuspendUser)
		route.Delete("/platform-admin/users/{user}/suspension", platformadmin.ReactivateUser)
		route.Delete("/platform-admin/users/{user}", platformadmin.DestroyUser)
		route.Get("/platform-admin/plans", platformadmin.Plans).Name("platform-admin.plans")
		route.Post("/platform-admin/plans", platformadmin.StorePlan)
		route.Put("/platform-admin/plans/{plan}", platformadmin.UpdatePlan)
		route.Delete("/platform-admin/plans/{plan}", platformadmin.DestroyPlan)
		route.Get("/platform-admin/activity", platformadmin.Activity).Name("platform-admin.activity")
		route.Post("/organizations/{organization}/hr/members", hr.StoreMember)
		route.Delete("/organizations/{organization}/hr/members/{member}", hr.DeactivateMember)
		route.Put("/organizations/{organization}/hr/people/{user}", hr.UpdatePerson)
		route.Get("/organizations/{organization}/hr/employees/{member}", hr.ShowEmployee)
		route.Get("/organizations/{organization}/hr/hierarchy", hr.ShowHierarchy)
		route.Put("/organizations/{organization}/hr/members/{member}/supervisor", hr.UpdateSupervisor)
		route.Get("/organization-invitations/{token}", hr.ShowInvitation).Name("organization-invitations.show")
		route.Post("/organization-invitations/{token}", hr.AcceptInvitation)
		route.Get("/organizations/{organization}/hr/loans", hr.ShowLoans)
		route.Post("/organizations/{organization}/hr/loans", hr.StoreLoan)
		route.Post("/organizations/{organization}/hr/loans/{loan}/repayments", hr.StoreLoanRepayment)
		route.Get("/organizations/{organization}/hr/reimbursements", hr.ShowReimbursements)
		route.Post("/organizations/{organization}/hr/reimbursements", hr.StoreReimbursement)
		route.Patch("/organizations/{organization}/hr/reimbursements/{reimbursement}", hr.UpdateReimbursement)
		route.Post("/organizations/{organization}/hr/shifts", hr.StoreShift)
		route.Post("/organizations/{organization}/hr/roster", hr.StoreRosterEntry)
		route.Patch("/organizations/{organization}/hr/roster/{entry}", hr.PublishRosterEntry)
		route.Delete("/organizations/{organization}/hr/roster/{entry}", hr.DeleteRosterEntry)
		route.Post("/organizations/{organization}/hr/attendance", hr.ClockIn)
		route.Patch("/organizations/{organization}/hr/attendance", hr.ClockOut)
		route.Patch("/organizations/{organization}/hr/attendance/{entry}", hr.CorrectAttendance)
		route.Post("/organizations/{organization}/hr/attendance/break", hr.StartBreak)
		route.Patch("/organizations/{organization}/hr/attendance/break", hr.EndBreak)
		route.Patch("/organizations/{organization}/hr/attendance/network", hr.UpdateAttendanceNetwork)
		route.Post("/organizations/{organization}/hr/attendance-adjustments", hr.StoreAttendanceAdjustment)
		route.Patch("/organizations/{organization}/hr/attendance-adjustments/{adjustment}", hr.ReviewAttendanceAdjustment)
		route.Post("/organizations/{organization}/hr/leave-policies", hr.StoreLeavePolicy)
		route.Patch("/organizations/{organization}/hr/leave-policies/{policy}", hr.UpdateLeavePolicy)
		route.Post("/organizations/{organization}/hr/leave-requests", hr.StoreLeaveRequest)
		route.Patch("/organizations/{organization}/hr/leave-requests/{request}", hr.UpdateLeaveRequest)
		route.Post("/organizations/{organization}/hr/documents", hr.StoreDocument).Middleware(middleware.ThrottlePerMinute(20))
		route.Get("/organizations/{organization}/hr/documents/{document}", hr.DownloadDocument)
		route.Put("/organizations/{organization}/hr/documents/{document}", hr.UpdateContract).Middleware(middleware.ThrottlePerMinute(20))
		route.Patch("/organizations/{organization}/hr/documents/{document}", hr.PublishDocument)
		route.Post("/organizations/{organization}/hr/payroll", hr.StorePayroll)
		route.Post("/organizations/{organization}/hr/shift-assignments", hr.AssignEmployeeShift)
		route.Post("/organizations/{organization}/hr/payroll-runs", hr.StorePayrollRun)
		route.Post("/organizations/{organization}/hr/payroll-regenerations", hr.RegeneratePayrollSelection)
		route.Post("/organizations/{organization}/hr/payroll-publications", hr.PublishPayrollSelection)
		route.Post("/organizations/{organization}/hr/salaries", hr.StoreSalary)
		route.Delete("/organizations/{organization}/hr/salaries/{salary}", hr.DestroySalary)
		route.Get("/organizations/{organization}/hr/payroll-export", hr.ExportPayroll)
		route.Post("/organizations/{organization}/hr/payments", hr.StorePayment)
		route.Post("/organizations/{organization}/hr/payroll/{payroll}/regenerate", hr.RegeneratePayroll)
		route.Patch("/organizations/{organization}/hr/payroll/{payroll}", hr.PublishPayroll)
		route.Get("/organizations/{organization}/hr/payroll/{payroll}", hr.DownloadPayroll)
		route.Post("/teams", teams.Store).Middleware(middleware.ThrottlePerMinute(10))
		route.Post("/team-memberships", teammemberships.Store).Middleware(middleware.ThrottlePerMinute(5))
		route.Put("/current-team", currentteams.Update)
		route.Post("/teams/{team}/invitations", teaminvitations.Store).Middleware(middleware.ThrottlePerMinute(10))
		route.Post("/invitations/{token}/accept", invitationacceptances.Store).Middleware(middleware.ThrottlePerMinute(10))
	})

	if cfg.App.Env == config.Local {
		route.Get("/mail-previews/{mail}", mailpreviews.Show)
	}

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
