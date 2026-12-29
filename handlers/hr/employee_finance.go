package hr

import (
	"app/models"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

type loanSummary struct {
	models.HRLoan
	Balance    int64                    `json:"balance"`
	Repayments []models.HRLoanRepayment `json:"repayments"`
}

func ShowLoans(r *web.Request) *web.Response {
	return showFinance(r, "loans")
}

func ShowReimbursements(r *web.Request) *web.Response {
	return showFinance(r, "reimbursements")
}

func showFinance(r *web.Request, section string) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.organization.HREnabled {
			return web.Abort(404)
		}
		inertia.EncryptHistory(r)
		members, err := financeMembers(r, a)
		if err != nil {
			return web.Fail(err)
		}
		jurisdiction, err := payrollJurisdiction(r, a.organization, a.userID)
		if err != nil {
			return web.Fail(err)
		}
		props := inertia.Props{
			"organization": a.organization, "admin": a.finance, "memberId": a.member.ID,
			"members": members, "section": section, "jurisdiction": jurisdiction,
		}
		if section == "loans" {
			loans, err := financeLoans(r, a)
			if err != nil {
				return web.Fail(err)
			}
			props["loans"] = loans
		} else {
			claims := model.Query[models.HRReimbursement]().WhereEq("organization_id", a.organization.ID)
			if !a.finance {
				claims = claims.WhereEq("member_id", a.member.ID)
			}
			entries, err := claims.OrderByDesc("id").Get(r)
			if err != nil {
				return web.Fail(err)
			}
			props["reimbursements"] = entries
		}
		return inertia.Render("Organizations/EmployeeFinance", props).WithHeader("Cache-Control", "private, no-store")
	})
}

func financeMembers(r *web.Request, a access) ([]map[string]any, error) {
	query := model.Query[models.OrganizationMember]().WhereEq("organization_id", a.organization.ID)
	if !a.finance {
		query = query.WhereEq("id", a.member.ID)
	}
	members, err := query.With("user").OrderBy("id").Get(r)
	if err != nil {
		return nil, err
	}
	return summarizeMembers(members), nil
}

func financeLoans(r *web.Request, a access) ([]loanSummary, error) {
	query := model.Query[models.HRLoan]().WhereEq("organization_id", a.organization.ID)
	if !a.finance {
		query = query.WhereEq("member_id", a.member.ID)
	}
	loans, err := query.OrderByDesc("id").Get(r)
	if err != nil {
		return nil, err
	}
	ids := make([]int64, 0, len(loans))
	for _, loan := range loans {
		ids = append(ids, loan.ID)
	}
	repayments, err := model.Query[models.HRLoanRepayment]().WhereIn("loan_id", ids).
		OrderByDesc("paid_on").OrderByDesc("id").Get(r)
	if err != nil {
		return nil, err
	}
	byLoan := make(map[int64][]models.HRLoanRepayment)
	for _, repayment := range repayments {
		byLoan[repayment.LoanID] = append(byLoan[repayment.LoanID], repayment)
	}
	summaries := make([]loanSummary, 0, len(loans))
	for _, loan := range loans {
		entry := loanSummary{HRLoan: loan, Balance: loan.Principal, Repayments: byLoan[loan.ID]}
		for _, repayment := range entry.Repayments {
			entry.Balance -= repayment.Amount
		}
		summaries = append(summaries, entry)
	}
	return summaries, nil
}
