package leaddocuments

import (
	"app/actions"
	"app/handlers/leads"
	"app/handlers/taskfiles"
	"app/models"
	"context"
	"errors"
	"log/slog"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewDocument struct {
	File *web.Upload `json:"file"`
}

func (f *NewDocument) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.File, rule.Required, rule.Mimes(taskfiles.Types...), rule.Max(10240)))
}

func Store(r *web.Request) *web.Response {
	_, lead, err := leads.MemberLead(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewDocument]()
	if err != nil {
		return web.Fail(err)
	}
	path, err := input.File.Store(r, storage.Use("local"), "lead-documents")
	if err != nil {
		return web.Fail(err)
	}
	user := models.CurrentUser(r)
	document := models.LeadDocument{LeadID: lead.ID, UserID: &user.ID, Name: input.File.Name, Path: path, Size: input.File.Size}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &document); err != nil {
			return err
		}
		return actions.RecordLeadActivity(ctx, lead.ID, user.ID, "document", "added "+document.Name)
	})
	if err != nil {
		return web.Fail(errors.Join(err, storage.Use("local").Delete(r, path)))
	}
	inertia.Flash(r, "status", "Document added.")
	return web.Back()
}

func Show(r *web.Request) *web.Response {
	document, err := memberDocument(r)
	if err != nil {
		return web.Fail(err)
	}
	response := web.DiskDownload(storage.From(r).Disk("local"), document.Path, document.Name)
	response.Header.Set("Cache-Control", "private, no-store")
	return response
}

func Destroy(r *web.Request) *web.Response {
	document, err := memberDocument(r)
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Delete(ctx, document); err != nil {
			return err
		}
		return actions.RecordLeadActivity(ctx, document.LeadID, models.CurrentUser(r).ID, "document", "removed "+document.Name)
	})
	if err != nil {
		return web.Fail(err)
	}
	if err := storage.Use("local").Delete(context.WithoutCancel(r), document.Path); err != nil {
		slog.WarnContext(r, "Could not remove a deleted lead document", "document_id", document.ID, "error", err)
	}
	inertia.Flash(r, "status", "Document removed.")
	return web.Back()
}

func memberDocument(r *web.Request) (*models.LeadDocument, error) {
	_, lead, err := leads.MemberLead(r)
	if err != nil {
		return nil, err
	}
	document, err := model.FromRoute[models.LeadDocument](r, "document")
	if err != nil {
		return nil, err
	}
	if document.LeadID != lead.ID {
		return nil, &db.NotFoundError{Table: "lead_documents"}
	}
	return &document, nil
}
