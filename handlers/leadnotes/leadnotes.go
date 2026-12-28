// Package leadnotes adds notes to a lead's timeline.
package leadnotes

import (
	"app/actions"
	"app/handlers/leads"
	"app/models"

	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewNote struct {
	Body string `json:"body"`
}

func (f *NewNote) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Body, rule.Required, rule.Max(2000)))
}

func Store(r *web.Request) *web.Response {
	_, lead, err := leads.MemberLead(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewNote]()
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.RecordLeadActivity(r, lead.ID, models.CurrentUser(r).ID, "note", input.Body); err != nil {
		return web.Fail(err)
	}
	return web.Back()
}
