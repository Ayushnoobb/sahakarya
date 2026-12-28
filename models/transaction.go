package models

import (
	"time"

	"go.laravel.com/date"
)

const (
	// A receivable is money coming in; spent is money going out.
	TransactionReceivable = "receivable"
	TransactionSpent      = "spent"

	// Pending money is still owed; done means it was received or paid.
	TransactionPending = "pending"
	TransactionDone    = "done"
)

type Transaction struct {
	ID        int64      `json:"id"`
	TeamID    int64      `json:"team_id"`
	CreatedBy *int64     `json:"created_by"`
	Kind      string     `json:"kind"`
	Status    string     `json:"status"`
	Title     string     `json:"title"`
	Party     string     `json:"party"`
	Category  string     `json:"category"`
	Amount    int64      `json:"amount"`
	EntryDate date.Date  `json:"entry_date"`
	DueDate   *date.Date `json:"due_date"`
	Notes     string     `json:"notes"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
}
