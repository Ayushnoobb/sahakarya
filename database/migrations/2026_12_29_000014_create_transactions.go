package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createTransactions(ctx context.Context) error {
	return schema.Create(ctx, "transactions", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("team_id").Constrained().CascadeOnDelete()
		t.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		t.String("kind").Length(12)
		t.String("status").Length(10).Default("pending")
		t.String("title").Length(160)
		t.String("party").Length(120).Default("")
		t.String("category").Length(60).Default("")
		t.BigInteger("amount")
		t.Date("entry_date")
		t.Date("due_date").Nullable()
		t.Text("notes").Default("")
		t.Timestamps()
		t.Index("team_id", "entry_date")
	})
}
