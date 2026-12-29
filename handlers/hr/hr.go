package hr

import (
	"context"
	"fmt"
	"regexp"

	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/web"
)

type access struct {
	organization models.Organization
	userID       int64
	member       models.OrganizationMember
	owner        bool
	// manager invites people and sets roles; admin runs HR; finance runs pay.
	manager bool
	admin   bool
	finance bool
}

func (a *access) grant() {
	a.manager = a.owner || a.member.ManagesPeople()
	a.admin = a.owner || a.member.ManagesHR()
	a.finance = a.owner || a.member.ManagesPay()
}

func authorized(r *web.Request, handler func(*web.Request, access) *web.Response) *web.Response {
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	userID := models.CurrentUser(r).ID
	a := access{organization: org, userID: userID, owner: org.OwnerID == userID}
	a.member, err = model.Query[models.OrganizationMember]().WhereEq("organization_id", org.ID).WhereEq("user_id", userID).WhereEq("active", true).First(r)
	if err != nil && !db.IsNotFound(err) {
		return web.Fail(err)
	}
	if !a.owner && a.member.ID == 0 {
		return web.Abort(404)
	}
	a.grant()
	return handler(r, a)
}

func write(r *web.Request, a access, change func(context.Context) error) *web.Response {
	return writeThen(r, a, change, backTo(r, a, redirect(a.organization.ID)))
}

var employeePath = regexp.MustCompile(`^/organizations/(\d+)/hr/employees/\d+(#[a-z]+)?$`)

// backTo returns people who saved from an employee profile to that profile.
func backTo(r *web.Request, a access, fallback *web.Response) *web.Response {
	to := r.URL.Query().Get("return_to")
	if to == fmt.Sprintf("/organizations/%d/hr/schedule", a.organization.ID) {
		return web.Redirect(to)
	}
	if match := employeePath.FindStringSubmatch(to); match != nil && match[1] == fmt.Sprint(a.organization.ID) {
		return web.Redirect(to)
	}
	return fallback
}

func writeThen(r *web.Request, a access, change func(context.Context) error, done *web.Response) *web.Response {
	err := db.Transaction(r, func(ctx context.Context) error {
		org, err := model.Query[models.Organization]().WhereEq("id", a.organization.ID).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		if !org.HREnabled {
			return invalid("organization", "HR is disabled for this organization.")
		}
		if !a.owner {
			current, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", org.ID).WhereEq("user_id", a.userID).WhereEq("active", true).First(ctx)
			if db.IsNotFound(err) || (err == nil && current.Role != a.member.Role) {
				return invalid("organization", "Your organization access changed. Reload the page.")
			}
			if err != nil {
				return err
			}
		}
		return change(ctx)
	})
	if err != nil {
		return web.Fail(err)
	}
	return done
}

func redirect(id int64) *web.Response {
	return web.Redirect(fmt.Sprintf("/organizations/%d/hr", id))
}

func invalid(field, message string) error {
	var fields validation.Errors
	fields.Add(field, message)
	return &web.InputError{Fields: fields}
}

func Show(r *web.Request) *web.Response {
	return showWorkspace(r, "")
}

func ShowSchedule(r *web.Request) *web.Response {
	return showWorkspace(r, "schedule")
}

func showWorkspace(r *web.Request, section string) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		inertia.EncryptHistory(r)
		props := inertia.Props{
			"organization": a.organization, "owner": a.owner, "admin": a.admin, "finance": a.finance, "memberId": a.member.ID,
			"section": section,
		}
		if !a.organization.HREnabled {
			return inertia.Render("Organizations/HR", props)
		}
		if err := loadWorkspace(r, a, props); err != nil {
			return web.Fail(err)
		}
		return inertia.Render("Organizations/HR", props)
	})
}

func loadWorkspace(r *web.Request, a access, props inertia.Props) error {
	id := a.organization.ID
	members := model.Query[models.OrganizationMember]().WhereEq("organization_id", id)
	roster := model.Query[models.HRRosterEntry]().WhereEq("organization_id", id)
	attendance := model.Query[models.HRAttendanceEntry]().WhereEq("organization_id", id)
	adjustments := model.Query[models.HRAttendanceAdjustment]().WhereEq("organization_id", id)
	requests := model.Query[models.HRLeaveRequest]().WhereEq("organization_id", id)
	documents := model.Query[models.HRDocument]().WhereEq("organization_id", id)
	payroll := model.Query[models.HRPayrollEntry]().WhereEq("organization_id", id)
	payments := model.Query[models.HRPayment]().WhereEq("organization_id", id)
	if !a.finance {
		members = members.WhereEq("id", a.member.ID)
		payroll = payroll.WhereEq("member_id", a.member.ID).WhereNotNull("published_at")
		payments = payments.WhereEq("member_id", a.member.ID)
	}
	if !a.admin {
		roster = roster.WhereEq("member_id", a.member.ID).WhereEq("published", true)
		attendance = attendance.WhereEq("member_id", a.member.ID)
		adjustments = adjustments.WhereEq("member_id", a.member.ID)
		requests = requests.WhereEq("member_id", a.member.ID)
		documents = documents.WhereEq("member_id", a.member.ID).WhereEq("published", true)
	}
	people, err := members.With("user").OrderBy("id").Get(r)
	if err != nil {
		return err
	}
	props["members"] = summarizeMembers(people)
	if props["shifts"], err = model.Query[models.HRShift]().WhereEq("organization_id", id).OrderBy("name").Get(r); err != nil {
		return err
	}
	if props["roster"], err = roster.OrderByDesc("work_date").OrderByDesc("id").Limit(100).Get(r); err != nil {
		return err
	}
	attendanceEntries, err := attendance.OrderByDesc("clocked_in_at").OrderByDesc("id").Limit(100).Get(r)
	if err != nil {
		return err
	}
	props["attendance"] = attendanceEntries
	entryIDs := make([]int64, 0, len(attendanceEntries))
	for _, entry := range attendanceEntries {
		entryIDs = append(entryIDs, entry.ID)
	}
	if props["attendanceBreaks"], err = model.Query[models.HRAttendanceBreak]().WhereIn("entry_id", entryIDs).
		OrderBy("started_at").OrderBy("id").Get(r); err != nil {
		return err
	}
	if props["attendanceAdjustments"], err = adjustments.OrderByDesc("id").Limit(100).Get(r); err != nil {
		return err
	}
	props["canPunch"] = !a.organization.RestrictAttendanceIP || allowedAttendanceIP(r.IP(), a.organization.AttendanceIPRanges())
	if a.admin {
		props["attendanceNetworks"] = a.organization.AttendanceIPRanges()
		props["attendanceClientIP"] = r.IP()
	}
	policies, err := model.Query[models.HRLeavePolicy]().WhereEq("organization_id", id).OrderByDesc("year").OrderBy("name").Get(r)
	if err != nil {
		return err
	}
	props["policies"] = policies
	if a.member.ID != 0 {
		open, err := openAttendance(r, a)
		if err != nil && !db.IsNotFound(err) {
			return err
		}
		props["clockedIn"] = err == nil
		if open.ID != 0 {
			_, err := openBreak(r, open.ID)
			if err != nil && !db.IsNotFound(err) {
				return err
			}
			props["onBreak"] = err == nil
		}
		balances, err := leaveBalances(r, a.member.ID, policies)
		if err != nil {
			return err
		}
		props["balances"] = balances
	}
	if props["requests"], err = requests.OrderByDesc("id").Limit(100).Get(r); err != nil {
		return err
	}
	if props["documents"], err = documents.OrderByDesc("id").Limit(100).Get(r); err != nil {
		return err
	}
	entries, err := payroll.OrderByDesc("period").OrderByDesc("id").Get(r)
	if err != nil {
		return err
	}
	summaries := make([]payrollSummary, 0, len(entries))
	for _, entry := range entries {
		summaries = append(summaries, payrollSummary{
			HRPayrollEntry: entry, GrossPay: entry.GrossPay(), Deductions: entry.Deductions(), NetPay: entry.NetPay(),
		})
	}
	props["payroll"] = summaries
	if props["salaries"], err = salarySummaries(r, a); err != nil {
		return err
	}
	props["payrollRules"] = models.PayrollRulesFor(a.organization.PayrollJurisdiction)
	props["payments"], err = payments.OrderByDesc("paid_on").OrderByDesc("id").Get(r)
	return err
}

func summarizeMembers(people []models.OrganizationMember) []map[string]any {
	directory := make([]map[string]any, 0, len(people))
	for _, person := range people {
		directory = append(directory, map[string]any{
			"id": person.ID, "name": person.User.Name, "role": person.Role, "job_title": person.JobTitle, "active": person.Active,
		})
	}
	return directory
}

type Settings struct {
	Enabled string `json:"enabled"`
}

func UpdateSettings(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.owner {
			return web.Abort(403)
		}
		input, err := r.Bind[Settings]()
		if err != nil {
			return web.Fail(err)
		}
		if input.Enabled != "on" && input.Enabled != "off" {
			return web.Fail(invalid("enabled", "Choose whether HR is enabled."))
		}
		err = db.Transaction(r, func(ctx context.Context) error {
			organization, err := model.Query[models.Organization]().WhereEq("id", a.organization.ID).LockForUpdate().First(ctx)
			if err != nil {
				return err
			}
			organization.HREnabled = input.Enabled == "on"
			if err := model.Save(ctx, &organization); err != nil || !organization.HREnabled {
				return err
			}
			// The owner is staff too: without a record they could not punch in or be paid.
			enrolled, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", organization.ID).WhereEq("user_id", a.userID).Exists(ctx)
			if err != nil || enrolled {
				return err
			}
			return saveMember(ctx, organization.ID, a.userID, models.OrganizationHRAdmin, "")
		})
		if err != nil {
			return web.Fail(err)
		}
		return redirect(a.organization.ID)
	})
}
