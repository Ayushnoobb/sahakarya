package feature_test

import (
	"app/database/factories"
	"app/models"
	"app/tests"
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"
)

func TestMoneyComingInAndGoingOutIsTrackedByMonth(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	guest := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team := branchOf(t, client, owner, "Studio")
	if err := model.Create(client.Context(), &models.TeamMembership{TeamID: team.ID, UserID: guest.ID, Role: models.TeamGuest}); err != nil {
		t.Fatal(err)
	}
	base := fmt.Sprintf("/teams/%d/transactions", team.ID)
	page := base + "?month=2026-11"
	browser := client.ActingAs(&owner).From(page)

	browser.Post(base, url.Values{"kind": {"gift"}, "status": {"lost"}, "title": {" "}, "amount": {"0"}}).
		AssertInvalid("kind", "status", "title", "amount", "entry_date")
	entry := func(kind, status, title, amount, day string) url.Values {
		return url.Values{"kind": {kind}, "status": {status}, "title": {title}, "amount": {amount}, "entry_date": {day}, "category": {"Design"}}
	}
	browser.Post(base, entry("receivable", "done", "Website invoice", "50000", "2026-11-03")).AssertRedirect(page)
	browser.Post(base, entry("receivable", "pending", "Retainer", "20000", "2026-11-20")).AssertRedirect(page)
	browser.Post(base, entry("spent", "done", "Hosting", "8000", "2026-11-05")).AssertRedirect(page)
	browser.Post(base, entry("spent", "done", "Laptop", "120000", "2026-09-10")).AssertRedirect(page)
	browser.Post(base, entry("spent", "done", "Old rent", "30000", "2026-01-10")).AssertRedirect(page)

	overview := fmt.Sprintf("/teams/%d/transaction-overview?month=2026-11", team.ID)
	browser.Get(page).AssertOK().AssertInertia("Transactions/Index").AssertProp("month", "2026-11").
		AssertProp("entries.0.title", "Retainer").AssertProp("entries.2.title", "Website invoice").AssertPropMissing("entries.3").
		AssertProp("categories.0", "Design")
	browser.Get(overview).AssertOK().AssertInertia("Transactions/Overview").AssertProp("month", "2026-11").AssertPropMissing("entries.3").
		AssertProp("trend.5.month", "2026-11").AssertProp("trend.5.received", 50000).AssertProp("trend.5.spent", 8000).
		AssertProp("trend.3.month", "2026-09").AssertProp("trend.3.spent", 120000).AssertProp("trend.0.spent", 0)
	client.ActingAs(&outsider).Get(overview).AssertStatus(404)
	browser.Get(base + "?month=nonsense").AssertOK().AssertPropMissing("entries.0")
	client.ActingAs(&outsider).Get(page).AssertStatus(404)

	retainer, err := model.Query[models.Transaction]().WhereEq("title", "Retainer").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("%s/%d", base, retainer.ID)
	browser.Put(path+"/status", url.Values{"status": {"done"}}).AssertRedirect(page)
	browser.Get(overview).AssertProp("trend.5.received", 70000)
	browser.Put(path, entry("receivable", "pending", "Retainer for December", "25000", "2026-12-01")).AssertRedirect(page)
	client.AssertDatabaseHas("transactions", db.Values{"id": retainer.ID, "title": "Retainer for December", "amount": 25000, "status": "pending"})

	visitor := client.ActingAs(&guest)
	visitor.Get(page).AssertOK()
	visitor.Post(base, entry("spent", "done", "Snacks", "500", "2026-11-06")).AssertStatus(403)
	visitor.Delete(path).AssertStatus(403)

	browser.Delete(path).AssertRedirect(page)
	client.AssertDatabaseMissing("transactions", db.Values{"id": retainer.ID})
}
