package hr

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"fmt"
	"net/http"
	"strings"
	"time"

	"app/actions"
	"app/mails"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewMember struct {
	Email    string `json:"email"`
	Role     string `json:"role"`
	JobTitle string `json:"job_title"`
}

func (f *NewMember) Rules() validation.Rules {
	f.Email = strings.ToLower(strings.TrimSpace(f.Email))
	f.JobTitle = strings.TrimSpace(f.JobTitle)
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Role, rule.Required, rule.In(models.OrganizationRoles...)),
		rule.Field(&f.JobTitle, rule.Max(100)),
	)
}

func StoreMember(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.manager {
			return web.Abort(403)
		}
		input, err := r.Validate[NewMember]()
		if err != nil {
			return web.Fail(err)
		}
		token, digest := actions.NewInvitationToken()
		link, err := urls.Route(r, "organization-invitations.show", "token", token)
		if err != nil {
			return web.Fail(err)
		}
		response := write(r, a, func(ctx context.Context) error {
			if strings.EqualFold(input.Email, models.CurrentUser(r).Email) {
				token = ""
				return saveMember(ctx, a.organization.ID, a.userID, input.Role, input.JobTitle)
			}
			invite, err := model.Query[models.OrganizationInvitation]().WhereEq("organization_id", a.organization.ID).WhereEq("email", input.Email).First(ctx)
			fresh := db.IsNotFound(err)
			if err != nil && !fresh {
				return err
			}
			invite.OrganizationID, invite.Email = a.organization.ID, input.Email
			invite.Role, invite.JobTitle = input.Role, input.JobTitle
			invite.TokenHash, invite.AcceptedAt = digest, nil
			invite.ExpiresAt = date.Now(ctx).Add(7 * 24 * time.Hour)
			if fresh {
				err = model.Create(ctx, &invite)
			} else {
				err = model.Save(ctx, &invite)
			}
			if err != nil {
				return err
			}
			notice := mails.OrganizationInvitation(a.organization.Name, models.CurrentUser(r).Name, input.Role, input.JobTitle, link)
			return mail.To(mail.Addr(input.Email)).Queue(ctx, notice)
		})
		if response.Status == http.StatusFound && token != "" {
			inertia.Flash(r, "hrInvitation", link)
		}
		return response
	})
}

func ShowInvitation(r *web.Request) *web.Response {
	invite, err := currentInvitation(r)
	if db.IsNotFound(err) {
		return web.Abort(404)
	}
	if err != nil {
		return web.Fail(err)
	}
	org, err := model.Find[models.Organization](r, invite.OrganizationID)
	if err != nil {
		return web.Fail(err)
	}
	if !org.HREnabled {
		return web.Abort(404)
	}
	inertia.EncryptHistory(r)
	return inertia.Render("Organizations/AcceptInvitation", inertia.Props{
		"organizationName": org.Name, "token": r.PathValue("token"),
	}).WithHeader("Referrer-Policy", "no-referrer")
}

func AcceptInvitation(r *web.Request) *web.Response {
	invite, err := currentInvitation(r)
	if db.IsNotFound(err) {
		return web.Abort(404)
	}
	if err != nil {
		return web.Fail(err)
	}
	err = db.Transaction(r, func(ctx context.Context) error {
		org, err := model.Query[models.Organization]().WhereEq("id", invite.OrganizationID).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		if !org.HREnabled {
			return sql.ErrNoRows
		}
		fresh, err := model.Query[models.OrganizationInvitation]().WhereEq("token_hash", invite.TokenHash).WhereNull("accepted_at").
			Where("expires_at", ">", date.Now(ctx)).First(ctx)
		if err != nil {
			return err
		}
		if err := saveMember(ctx, org.ID, models.CurrentUser(r).ID, fresh.Role, fresh.JobTitle); err != nil {
			return err
		}
		now := date.Now(ctx)
		fresh.AcceptedAt = &now
		return model.Save(ctx, &fresh)
	})
	if db.IsNotFound(err) {
		return web.Abort(404)
	}
	if err != nil {
		return web.Fail(err)
	}
	return redirect(invite.OrganizationID)
}

func currentInvitation(r *web.Request) (models.OrganizationInvitation, error) {
	digest := sha256.Sum256([]byte(r.PathValue("token")))
	return model.Query[models.OrganizationInvitation]().WhereEq("token_hash", fmt.Sprintf("%x", digest)).
		WhereEq("email", strings.ToLower(models.CurrentUser(r).Email)).WhereNull("accepted_at").
		Where("expires_at", ">", date.Now(r)).First(r)
}

func saveMember(ctx context.Context, orgID, userID int64, role, title string) error {
	member, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", orgID).WhereEq("user_id", userID).First(ctx)
	if db.IsNotFound(err) || (err == nil && !member.Active) {
		if err := actions.CheckOrganizationSeat(ctx, orgID, userID); err != nil {
			return err
		}
	}
	if db.IsNotFound(err) {
		return model.Create(ctx, &models.OrganizationMember{OrganizationID: orgID, UserID: userID, Role: role, JobTitle: title, Active: true})
	}
	if err != nil {
		return err
	}
	member.Role, member.JobTitle = role, title
	member.Active = true
	return model.Save(ctx, &member)
}

type PersonDetails struct {
	Role     string `json:"role"`
	JobTitle string `json:"job_title"`
}

func (f *PersonDetails) Rules() validation.Rules {
	f.JobTitle = strings.TrimSpace(f.JobTitle)
	return validation.For(f,
		rule.Field(&f.Role, rule.Required, rule.In(models.OrganizationRoles...)),
		rule.Field(&f.JobTitle, rule.Max(100)),
	)
}

// UpdatePerson sets the HR role and job title of someone in one of the organization's
// branches, enrolling them as an employee if they are not one yet.
func UpdatePerson(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.manager {
			return web.Abort(403)
		}
		person, err := model.FromRoute[models.User](r, "user")
		if err != nil {
			return web.Fail(err)
		}
		input, err := r.Validate[PersonDetails]()
		if err != nil {
			return web.Fail(err)
		}
		if person.ID == a.organization.OwnerID && !a.owner {
			return web.Abort(403)
		}
		return writeThen(r, a, func(ctx context.Context) error {
			branches, err := model.Query[models.Team]().WhereEq("organization_id", a.organization.ID).Pluck[int64](ctx, "id")
			if err != nil {
				return err
			}
			inBranch, err := model.Query[models.TeamMembership]().WhereIn("team_id", branches).WhereEq("user_id", person.ID).Exists(ctx)
			if err != nil {
				return err
			}
			if !inBranch {
				// People invited straight into HR have no branch, but are staff already.
				inBranch, err = model.Query[models.OrganizationMember]().WhereEq("organization_id", a.organization.ID).
					WhereEq("user_id", person.ID).WhereEq("active", true).Exists(ctx)
				if err != nil {
					return err
				}
			}
			if !inBranch {
				return invalid("role", "This person is not in any branch of the organization.")
			}
			return saveMember(ctx, a.organization.ID, person.ID, input.Role, input.JobTitle)
		}, backTo(r, a, web.RedirectRoute("dashboard")))
	})
}

func findMember(ctx context.Context, orgID, memberID int64) (models.OrganizationMember, error) {
	member, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", orgID).WhereEq("id", memberID).WhereEq("active", true).First(ctx)
	if db.IsNotFound(err) {
		return member, invalid("member_id", "Choose an employee in this organization.")
	}
	return member, err
}

func DeactivateMember(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.manager {
			return web.Abort(403)
		}
		member, err := model.FromRoute[models.OrganizationMember](r, "member")
		if err != nil {
			return web.Fail(err)
		}
		if member.OrganizationID != a.organization.ID {
			return web.Abort(404)
		}
		if member.UserID == a.organization.OwnerID && !a.owner {
			return web.Abort(403)
		}
		done := backTo(r, a, redirect(a.organization.ID))
		if r.URL.Query().Get("return_to") == "people" {
			done = web.RedirectRoute("dashboard")
		}
		return writeThen(r, a, func(ctx context.Context) error {
			current, err := model.Find[models.OrganizationMember](ctx, member.ID)
			if err != nil {
				return err
			}
			user, err := model.Find[models.User](ctx, current.UserID)
			if err != nil {
				return err
			}
			invite, err := model.Query[models.OrganizationInvitation]().WhereEq("organization_id", a.organization.ID).WhereEq("email", user.Email).First(ctx)
			if err != nil && !db.IsNotFound(err) {
				return err
			}
			if invite.ID != 0 {
				if err := model.Delete(ctx, &invite); err != nil {
					return err
				}
			}
			wasActive := current.Active
			current.Active = false
			if err := model.Save(ctx, &current); err != nil || !wasActive {
				return err
			}
			return actions.MailUser(ctx, user, mails.AccessRemoved(a.organization.Name))
		}, done)
	})
}
