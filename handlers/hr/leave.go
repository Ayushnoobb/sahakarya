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

type NewLeavePolicy struct {
	Name            string `json:"name"`
	Year            int    `json:"year"`
	Allowance       int    `json:"allowance"`
	CarryoverLimit  int    `json:"carryover_limit"`
	AllowancePeriod string `json:"allowance_period"`
	DeductExcess    string `json:"deduct_excess"`
}

func (f *NewLeavePolicy) Rules() validation.Rules {
	f.Name = strings.TrimSpace(f.Name)
	if f.AllowancePeriod == "" {
		f.AllowancePeriod = "year"
	}
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
		rule.Field(&f.Year, rule.Between(2000, 9999)),
		rule.Field(&f.Allowance, rule.Between(0, 366)),
		rule.Field(&f.CarryoverLimit, rule.Between(0, 366)),
		rule.Field(&f.AllowancePeriod, rule.In("month", "year")),
		rule.Field(&f.DeductExcess, rule.In("", "yes")),
	)
}

func StoreLeavePolicy(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[NewLeavePolicy]()
		if err != nil {
			return web.Fail(err)
		}
		if input.AllowancePeriod == "month" && (input.Allowance > 31 || input.CarryoverLimit > 0) {
			return web.Fail(invalid("allowance", "Monthly policies allow up to 31 days and no annual carryover."))
		}
		return write(r, a, func(ctx context.Context) error {
			exists, err := model.Query[models.HRLeavePolicy]().WhereEq("organization_id", a.organization.ID).
				WhereEq("name", input.Name).WhereEq("year", input.Year).Exists(ctx)
			if err != nil {
				return err
			}
			if exists {
				return invalid("name", "This leave type already has a policy for that year.")
			}
			return model.Create(ctx, &models.HRLeavePolicy{
				OrganizationID: a.organization.ID, Name: input.Name, Year: input.Year,
				Allowance: input.Allowance, CarryoverLimit: input.CarryoverLimit,
				AllowancePeriod: input.AllowancePeriod, DeductExcess: input.DeductExcess == "yes",
			})
		})
	})
}

type LeavePayrollSetting struct {
	DeductExcess string `json:"deduct_excess"`
}

func (f *LeavePayrollSetting) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.DeductExcess, rule.Required, rule.In("yes", "no")))
}

func UpdateLeavePolicy(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		policy, err := model.FromRoute[models.HRLeavePolicy](r, "policy")
		if err != nil {
			return web.Fail(err)
		}
		if policy.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		input, err := r.Validate[LeavePayrollSetting]()
		if err != nil {
			return web.Fail(err)
		}
		return write(r, a, func(ctx context.Context) error {
			if input.DeductExcess == "no" {
				approved, err := model.Query[models.HRLeaveRequest]().WhereEq("policy_id", policy.ID).
					WhereEq("status", "approved").Exists(ctx)
				if err != nil {
					return err
				}
				if approved {
					return invalid("deduct_excess", "This policy has approved leave. Keep its payroll treatment and use a new policy for future leave.")
				}
			}
			policy.DeductExcess = input.DeductExcess == "yes"
			return model.Save(ctx, &policy)
		})
	})
}

type NewLeaveRequest struct {
	PolicyID int64  `json:"policy_id"`
	StartsOn string `json:"starts_on"`
	EndsOn   string `json:"ends_on"`
}

func (f *NewLeaveRequest) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.PolicyID, rule.Required, rule.Min(1)),
		rule.Field(&f.StartsOn, rule.Required, rule.DateFormat(time.DateOnly)),
		rule.Field(&f.EndsOn, rule.Required, rule.DateFormat(time.DateOnly)),
	)
}

func StoreLeaveRequest(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if a.member.ID == 0 {
			return web.Abort(403)
		}
		input, err := r.Validate[NewLeaveRequest]()
		if err != nil {
			return web.Fail(err)
		}
		start, _ := time.Parse(time.DateOnly, input.StartsOn)
		end, _ := time.Parse(time.DateOnly, input.EndsOn)
		if end.Before(start) || end.Year() != start.Year() {
			return web.Fail(invalid("ends_on", "Choose an end date on or after the start, in the same calendar year."))
		}
		if start.Year() < date.Now(r).Year() {
			return web.Fail(invalid("starts_on", "Leave cannot be requested for a closed year."))
		}
		days := int(end.Sub(start)/(24*time.Hour)) + 1
		return write(r, a, func(ctx context.Context) error {
			policy, err := model.Query[models.HRLeavePolicy]().WhereEq("organization_id", a.organization.ID).WhereEq("id", input.PolicyID).First(ctx)
			if db.IsNotFound(err) {
				return invalid("policy_id", "Choose a leave policy in this organization.")
			}
			if err != nil {
				return err
			}
			if policy.Year != start.Year() {
				return invalid("starts_on", "The dates must fall within the leave policy year.")
			}
			if policy.AllowancePeriod == "month" && start.Month() != end.Month() {
				return invalid("ends_on", "Submit a separate request for each month under this policy.")
			}
			overlap, err := model.Query[models.HRLeaveRequest]().WhereEq("organization_id", a.organization.ID).WhereEq("member_id", a.member.ID).
				WhereIn("status", []string{"pending", "approved"}).Where("starts_on", "<=", input.EndsOn).Where("ends_on", ">=", input.StartsOn).Exists(ctx)
			if err != nil {
				return err
			}
			if overlap {
				return invalid("starts_on", "These dates overlap a pending or approved request.")
			}
			balance, err := leaveBalance(ctx, a.member.ID, policy, start)
			if err != nil {
				return err
			}
			if days > balance.Remaining && !policy.DeductExcess {
				return invalid("ends_on", "The request exceeds your available leave balance.")
			}
			if err := model.Create(ctx, &models.HRLeaveRequest{
				OrganizationID: a.organization.ID, MemberID: a.member.ID, PolicyID: policy.ID,
				StartsOn: input.StartsOn, EndsOn: input.EndsOn, Days: days, Status: "pending",
			}); err != nil {
				return err
			}
			notice := mails.LeaveRequested(a.organization.Name, models.CurrentUser(r).Name, policy.Name, input.StartsOn, input.EndsOn, days, actions.HRLink(ctx, a.organization.ID))
			return actions.MailOrganizationAdmins(ctx, a.organization, a.userID, notice)
		})
	})
}

type LeaveDecision struct {
	Status string `json:"status"`
}

func (f *LeaveDecision) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Status, rule.Required, rule.In("approved", "rejected", "cancelled")))
}

func UpdateLeaveRequest(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		request, err := model.FromRoute[models.HRLeaveRequest](r, "request")
		if err != nil {
			return web.Fail(err)
		}
		if request.OrganizationID != a.organization.ID || (!a.admin && request.MemberID != a.member.ID) {
			return web.Abort(404)
		}
		input, err := r.Validate[LeaveDecision]()
		if err != nil {
			return web.Fail(err)
		}
		if input.Status == "cancelled" {
			if request.MemberID != a.member.ID && !a.admin {
				return web.Abort(403)
			}
		} else if !a.admin || request.MemberID == a.member.ID {
			return web.Abort(403)
		}
		return write(r, a, func(ctx context.Context) error {
			current, err := model.Find[models.HRLeaveRequest](ctx, request.ID)
			if err != nil {
				return err
			}
			if current.Status != "pending" && !(current.Status == "approved" && input.Status == "cancelled" && a.admin) {
				return invalid("leave", "The request has already been reviewed.")
			}
			policy, err := model.Find[models.HRLeavePolicy](ctx, current.PolicyID)
			if err != nil {
				return err
			}
			if policy.Year < date.Now(ctx).Year() && (input.Status == "approved" || current.Status == "approved") {
				return invalid("leave", "Approved balances in a closed year are locked.")
			}
			if input.Status == "approved" || current.Status == "approved" {
				if err := checkPayrollLeaveLock(ctx, current, policy); err != nil {
					return err
				}
			}
			if input.Status == "approved" {
				start, err := time.Parse(time.DateOnly, current.StartsOn)
				if err != nil {
					return err
				}
				balance, err := leaveBalance(ctx, current.MemberID, policy, start)
				if err != nil {
					return err
				}
				if balance.Remaining < 0 && !policy.DeductExcess {
					return invalid("leave", "The available balance changed. Review the request again.")
				}
				if err := checkLeaveRoster(ctx, current); err != nil {
					return err
				}
			}
			current.Status = input.Status
			current.ReviewedBy = &a.userID
			if err := model.Save(ctx, &current); err != nil || current.MemberID == a.member.ID {
				return err
			}
			notice := mails.LeaveDecided(a.organization.Name, current.Status, policy.Name, current.StartsOn, current.EndsOn, current.Days, models.CurrentUser(r).Name, actions.HRLink(ctx, a.organization.ID))
			return actions.MailOrganizationMember(ctx, current.MemberID, notice)
		})
	})
}

func checkLeaveRoster(ctx context.Context, request models.HRLeaveRequest) error {
	start, err := time.Parse(time.DateOnly, request.StartsOn)
	if err != nil {
		return err
	}
	entries, err := model.Query[models.HRRosterEntry]().WhereEq("organization_id", request.OrganizationID).
		WhereEq("member_id", request.MemberID).WhereEq("published", true).
		Where("work_date", ">=", start.AddDate(0, 0, -1).Format(time.DateOnly)).Where("work_date", "<=", request.EndsOn).Get(ctx)
	if err != nil {
		return err
	}
	for _, entry := range entries {
		if entry.WorkDate >= request.StartsOn {
			return invalid("leave", "Remove overlapping published shifts before approving leave.")
		}
		shift, err := model.Find[models.HRShift](ctx, entry.ShiftID)
		if err != nil {
			return err
		}
		_, end, err := shiftWindow(entry.WorkDate, shift)
		if err != nil {
			return err
		}
		if end.After(start) {
			return invalid("leave", "Remove the overlapping overnight shift before approving leave.")
		}
	}
	return nil
}

type balance struct {
	PolicyID  int64  `json:"policy_id"`
	Allowance int    `json:"allowance"`
	Carryover int    `json:"carryover"`
	Approved  int    `json:"approved"`
	Pending   int    `json:"pending"`
	Remaining int    `json:"remaining"`
	Month     string `json:"month,omitempty"`
}

func leaveBalances(ctx context.Context, memberID int64, policies []models.HRLeavePolicy) ([]balance, error) {
	balances := make([]balance, 0, len(policies))
	for _, policy := range policies {
		now := date.Now(ctx)
		if policy.AllowancePeriod == "month" && policy.Year != now.Year() {
			continue
		}
		entry, err := leaveBalance(ctx, memberID, policy, now)
		if err != nil {
			return nil, err
		}
		balances = append(balances, entry)
	}
	return balances, nil
}

func leaveBalance(ctx context.Context, memberID int64, policy models.HRLeavePolicy, day time.Time) (balance, error) {
	result := balance{PolicyID: policy.ID, Allowance: policy.Allowance}
	counts := model.Query[models.HRLeaveRequest]().WhereEq("member_id", memberID).WhereEq("policy_id", policy.ID)
	if policy.AllowancePeriod == "month" {
		result.Month = day.Format("2006-01")
		start := time.Date(day.Year(), day.Month(), 1, 0, 0, 0, 0, time.UTC)
		counts = counts.Where("starts_on", ">=", start.Format(time.DateOnly)).
			Where("starts_on", "<", start.AddDate(0, 1, 0).Format(time.DateOnly))
	}
	var err error
	result.Approved, err = counts.WhereEq("status", "approved").Sum[int](ctx, "days")
	if err != nil {
		return result, err
	}
	result.Pending, err = counts.WhereEq("status", "pending").Sum[int](ctx, "days")
	if err != nil {
		return result, err
	}
	result.Carryover, err = leaveCarryover(ctx, memberID, policy)
	if err != nil {
		return result, err
	}
	result.Remaining = result.Allowance + result.Carryover - result.Approved - result.Pending
	return result, nil
}

func leaveCarryover(ctx context.Context, memberID int64, policy models.HRLeavePolicy) (int, error) {
	if policy.AllowancePeriod == "month" || policy.CarryoverLimit == 0 || policy.Year > date.Now(ctx).Year() {
		return 0, nil
	}
	prior, err := model.Query[models.HRLeavePolicy]().WhereEq("organization_id", policy.OrganizationID).
		WhereEq("name", policy.Name).WhereEq("year", policy.Year-1).WhereEq("allowance_period", "year").First(ctx)
	if db.IsNotFound(err) {
		return 0, nil
	}
	if err != nil {
		return 0, err
	}
	used, err := model.Query[models.HRLeaveRequest]().WhereEq("member_id", memberID).WhereEq("policy_id", prior.ID).
		WhereEq("status", "approved").Sum[int](ctx, "days")
	return min(policy.CarryoverLimit, max(0, prior.Allowance-used)), err
}
