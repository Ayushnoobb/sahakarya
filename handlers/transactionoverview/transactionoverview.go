// Package transactionoverview sums up a month of money coming in and going out.
package transactionoverview

import (
	"app/handlers/projects"
	"app/handlers/transactions"
	"app/models"
	"slices"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

// MonthTotal is what was received and spent in one month, pending money left out.
type MonthTotal struct {
	Month    string `json:"month"`
	Received int64  `json:"received"`
	Spent    int64  `json:"spent"`
}

const trendMonths = 6

func Show(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	start, err := transactions.Month(r)
	if err != nil {
		return web.Fail(err)
	}
	history, err := model.Query[models.Transaction]().WhereEq("team_id", team.ID).
		WhereBetween("entry_date", start.AddMonths(1-trendMonths), start.AddMonths(1).AddDays(-1)).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	entries := make([]models.Transaction, 0, len(history))
	trend := make([]MonthTotal, trendMonths)
	for i := range trend {
		trend[i].Month = start.AddMonths(i + 1 - trendMonths).Format("2006-01")
	}
	for _, entry := range history {
		month := entry.EntryDate.Format("2006-01")
		if month == trend[trendMonths-1].Month {
			entries = append(entries, entry)
		}
		at := slices.IndexFunc(trend, func(total MonthTotal) bool { return total.Month == month })
		if at < 0 || entry.Status != models.TransactionDone {
			continue
		}
		if entry.Kind == models.TransactionReceivable {
			trend[at].Received += entry.Amount
		} else {
			trend[at].Spent += entry.Amount
		}
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Transactions/Overview", inertia.Props{
		"team": team, "month": trend[trendMonths-1].Month, "entries": entries, "trend": trend,
	})
}
