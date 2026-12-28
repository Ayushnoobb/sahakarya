package transactions

import (
	"app/handlers/projects"
	"app/models"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type TransactionInput struct {
	Kind      string     `json:"kind"`
	Status    string     `json:"status"`
	Title     string     `json:"title"`
	Party     string     `json:"party"`
	Category  string     `json:"category"`
	Amount    int64      `json:"amount"`
	EntryDate *date.Date `json:"entry_date"`
	DueDate   *date.Date `json:"due_date"`
	Notes     string     `json:"notes"`
}

func (f *TransactionInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Kind, rule.Required, rule.In(models.TransactionReceivable, models.TransactionSpent)),
		rule.Field(&f.Status, rule.Required, rule.In(models.TransactionPending, models.TransactionDone)),
		rule.Field(&f.Title, rule.Required, rule.Max(160)),
		rule.Field(&f.Party, rule.Max(120)),
		rule.Field(&f.Category, rule.Max(60)),
		rule.Field(&f.Amount, rule.Required, rule.Min(1), rule.Max(1_000_000_000_000)),
		rule.Field(&f.EntryDate, rule.Required),
		rule.Field(&f.Notes, rule.Max(2000)),
	)
}

type Period struct {
	Month string `json:"month"`
}

func (f *Period) Rules() validation.Rules { return validation.For(f) }

// Month reads the month the page is asked for, falling back to the current one.
func Month(r *web.Request) (date.Date, error) {
	input, err := r.Query[Period]()
	if err != nil {
		return date.Date{}, err
	}
	first, err := time.Parse("2006-01", input.Month)
	if err != nil {
		first, _ = time.Parse("2006-01", date.Today(r).Format("2006-01"))
	}
	return date.Of(first), nil
}

func Index(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	start, err := Month(r)
	if err != nil {
		return web.Fail(err)
	}
	entries, err := model.Query[models.Transaction]().WhereEq("team_id", team.ID).
		WhereBetween("entry_date", start, start.AddMonths(1).AddDays(-1)).OrderByDesc("entry_date").OrderByDesc("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	categories, err := suggestions(r, team.ID, "category")
	if err != nil {
		return web.Fail(err)
	}
	parties, err := suggestions(r, team.ID, "party")
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Transactions/Index", inertia.Props{
		"team": team, "month": start.Format("2006-01"), "entries": entries, "categories": categories, "parties": parties,
	})
}

func Store(r *web.Request) *web.Response {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[TransactionInput]()
	if err != nil {
		return web.Fail(err)
	}
	entry := models.Transaction{TeamID: team.ID, CreatedBy: &models.CurrentUser(r).ID}
	input.fill(&entry)
	if err := model.Create(r, &entry); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Entry added.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	entry, err := MemberTransaction(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[TransactionInput]()
	if err != nil {
		return web.Fail(err)
	}
	input.fill(entry)
	if err := model.Save(r, entry); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Entry updated.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	entry, err := MemberTransaction(r)
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, entry); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Entry deleted.")
	return web.Back()
}

func (f TransactionInput) fill(entry *models.Transaction) {
	entry.Kind, entry.Status, entry.Title, entry.Party, entry.Category = f.Kind, f.Status, f.Title, f.Party, f.Category
	entry.Amount, entry.EntryDate, entry.DueDate, entry.Notes = f.Amount, *f.EntryDate, f.DueDate, f.Notes
}

// MemberTransaction resolves the entry in the route for a member of its team.
func MemberTransaction(r *web.Request) (*models.Transaction, error) {
	team, err := projects.MemberTeam(r)
	if err != nil {
		return nil, err
	}
	entry, err := model.FromRoute[models.Transaction](r, "transaction")
	if err != nil {
		return nil, err
	}
	if entry.TeamID != team.ID {
		return nil, &db.NotFoundError{Table: "transactions"}
	}
	return &entry, nil
}

// suggestions lists the categories or parties the team has used, for the form to offer again.
func suggestions(r *web.Request, teamID int64, column string) ([]string, error) {
	values, err := db.Table("transactions").WhereEq("team_id", teamID).Where(column, "!=", "").Distinct().OrderBy(column).Limit(200).Pluck[string](r, column)
	if err != nil {
		return nil, err
	}
	return values, nil
}
