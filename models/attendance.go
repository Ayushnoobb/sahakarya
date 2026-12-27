package models

import (
	"time"

	"go.laravel.com/db"
)

type HRAttendanceBreak struct {
	ID        int64      `json:"id"`
	EntryID   int64      `json:"entry_id"`
	StartedAt time.Time  `json:"started_at"`
	EndedAt   *time.Time `json:"ended_at"`
	CreatedAt time.Time  `json:"-"`
	UpdatedAt time.Time  `json:"-"`
}

type AttendanceBreakTimes struct {
	StartedAt time.Time `json:"started_at"`
	EndedAt   time.Time `json:"ended_at"`
}

type HRAttendanceAdjustment struct {
	ID             int64                           `json:"id"`
	OrganizationID int64                           `json:"-"`
	MemberID       int64                           `json:"member_id"`
	EntryID        *int64                          `json:"entry_id"`
	EntryRevision  int                             `json:"-"`
	ProposedIn     time.Time                       `json:"proposed_in"`
	ProposedOut    time.Time                       `json:"proposed_out"`
	ReplaceBreaks  bool                            `json:"replace_breaks"`
	ProposedBreaks db.JSON[[]AttendanceBreakTimes] `json:"proposed_breaks"`
	PreviousBreaks db.JSON[[]HRAttendanceBreak]    `json:"-"`
	Reason         string                          `json:"reason"`
	Status         string                          `json:"status"`
	ReviewedBy     *int64                          `json:"-"`
	ReviewedAt     *time.Time                      `json:"reviewed_at"`
	CreatedAt      time.Time                       `json:"created_at"`
	UpdatedAt      time.Time                       `json:"-"`
}
