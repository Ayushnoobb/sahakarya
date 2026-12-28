package models

import "time"

type HRLoan struct {
	ID                 int64     `json:"id"`
	OrganizationID     int64     `json:"-"`
	MemberID           int64     `json:"member_id"`
	Currency           string    `json:"currency"`
	Principal          int64     `json:"principal"`
	MonthlyInstallment int64     `json:"monthly_installment"`
	PaidOn             string    `json:"paid_on"`
	FirstPeriod        string    `json:"first_period"`
	Reference          string    `json:"reference"`
	CreatedAt          time.Time `json:"-"`
	UpdatedAt          time.Time `json:"-"`
}

type HRLoanRepayment struct {
	ID        int64     `json:"id"`
	LoanID    int64     `json:"loan_id"`
	PayrollID *int64    `json:"payroll_id"`
	Amount    int64     `json:"amount"`
	PaidOn    string    `json:"paid_on"`
	Reference *string   `json:"reference"`
	CreatedAt time.Time `json:"-"`
	UpdatedAt time.Time `json:"-"`
}

type HRReimbursement struct {
	ID               int64     `json:"id"`
	OrganizationID   int64     `json:"-"`
	MemberID         int64     `json:"member_id"`
	Description      string    `json:"description"`
	ExpenseOn        string    `json:"expense_on"`
	Currency         string    `json:"currency"`
	Amount           int64     `json:"amount"`
	Status           string    `json:"status"`
	PaidOn           *string   `json:"paid_on"`
	PaymentReference *string   `json:"payment_reference"`
	CreatedAt        time.Time `json:"-"`
	UpdatedAt        time.Time `json:"-"`
}
