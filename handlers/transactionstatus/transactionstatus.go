// Package transactionstatus marks an entry as received or paid, or as pending again.
package transactionstatus

import (
	"app/handlers/transactions"
	"app/models"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Status struct {
	Status string `json:"status"`
}

func (f *Status) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Status, rule.Required, rule.In(models.TransactionPending, models.TransactionDone)))
}

func Update(r *web.Request) *web.Response {
	entry, err := transactions.MemberTransaction(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[Status]()
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Update(r, entry, db.Values{"status": input.Status}); err != nil {
		return web.Fail(err)
	}
	return web.Back()
}
