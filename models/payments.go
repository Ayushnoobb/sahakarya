package models

import "time"

type HRPayment struct {
	ID             int64     `json:"id"`
	OrganizationID int64     `json:"-"`
	MemberID       int64     `json:"member_id"`
	PayrollID      *int64    `json:"payroll_id"`
	RecordedBy     *int64    `json:"-"`
	Kind           string    `json:"kind"`
	Currency       string    `json:"currency"`
	Amount         int64     `json:"amount"`
	PaidOn         string    `json:"paid_on"`
	Method         string    `json:"method"`
	Reference      string    `json:"reference"`
	CreatedAt      time.Time `json:"-"`
	UpdatedAt      time.Time `json:"-"`
}
