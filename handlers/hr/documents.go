package hr

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"app/actions"
	"app/mails"
	"app/models"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewDocument struct {
	MemberID int64       `json:"member_id"`
	Kind     string      `json:"kind"`
	Title    string      `json:"title"`
	Period   string      `json:"period"`
	File     *web.Upload `json:"file"`
}

func (f *NewDocument) Rules() validation.Rules {
	f.Title = strings.TrimSpace(f.Title)
	return validation.For(f,
		rule.Field(&f.MemberID, rule.Required, rule.Min(1)),
		rule.Field(&f.Kind, rule.Required, rule.In("contract", "payslip")),
		rule.Field(&f.Title, rule.Required, rule.Max(150)),
		rule.Field(&f.File, rule.Required, rule.Mimes("pdf"), rule.Max(10240)),
	)
}

func StoreDocument(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[NewDocument]()
		if err != nil {
			return web.Fail(err)
		}
		if input.Kind == "payslip" {
			if _, err := time.Parse("2006-01", input.Period); err != nil {
				return web.Fail(invalid("period", "Choose a pay month."))
			}
		} else {
			input.Period = ""
		}
		var path string
		response := write(r, a, func(ctx context.Context) error {
			if _, err := findMember(ctx, a.organization.ID, input.MemberID); err != nil {
				return err
			}
			path, err = input.File.Store(ctx, storage.Use("local"), fmt.Sprintf("hr/%d", a.organization.ID))
			if err != nil {
				return err
			}
			return model.Create(ctx, &models.HRDocument{
				OrganizationID: a.organization.ID, MemberID: input.MemberID, Kind: input.Kind,
				Title: input.Title, Period: input.Period, Path: path,
			})
		})
		if response.Status != http.StatusFound && path != "" {
			_ = storage.Use("local").Delete(r, path)
		}
		return response
	})
}

func PublishDocument(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		doc, err := model.FromRoute[models.HRDocument](r, "document")
		if err != nil {
			return web.Fail(err)
		}
		if doc.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		return write(r, a, func(ctx context.Context) error {
			wasPublished := doc.Published
			doc.Published = true
			if err := model.Save(ctx, &doc); err != nil || wasPublished {
				return err
			}
			notice := mails.DocumentPublished(a.organization.Name, doc.Title, doc.Kind, actions.HRLink(ctx, a.organization.ID))
			return actions.MailOrganizationMember(ctx, doc.MemberID, notice)
		})
	})
}

func DownloadDocument(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.organization.HREnabled {
			return web.Abort(404)
		}
		doc, err := model.FromRoute[models.HRDocument](r, "document")
		if err != nil {
			return web.Fail(err)
		}
		if doc.OrganizationID != a.organization.ID || (!a.admin && (doc.MemberID != a.member.ID || !doc.Published)) {
			return web.Abort(404)
		}
		response := web.DiskDownload(storage.From(r).Disk("local"), doc.Path, doc.Kind+".pdf")
		response.Header.Set("Cache-Control", "private, no-store")
		return response
	})
}
