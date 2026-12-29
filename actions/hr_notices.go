package actions

import (
	"context"
	"fmt"

	"app/mails"
	"app/models"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
)

func HRLink(ctx context.Context, organizationID int64) string {
	return urls.To(ctx, fmt.Sprintf("/organizations/%d/hr", organizationID))
}

func MailUser(ctx context.Context, user models.User, notice mails.Notice) error {
	return mail.To(mail.Addr(user.Email, user.Name)).Queue(ctx, notice)
}

func MailOrganizationMember(ctx context.Context, memberID int64, notice mails.Notice) error {
	member, err := model.Query[models.OrganizationMember]().WhereEq("id", memberID).With("user").First(ctx)
	if err != nil {
		return err
	}
	return MailUser(ctx, *member.User, notice)
}

// MailOrganizationAdmins reaches the owner and every active HR admin except
// the person who triggered the notice.
func MailOrganizationAdmins(ctx context.Context, organization models.Organization, exceptUserID int64, notice mails.Notice) error {
	ids, err := model.Query[models.OrganizationMember]().WhereEq("organization_id", organization.ID).
		WhereIn("role", []string{models.OrganizationHRAdmin, models.OrganizationAdmin}).WhereEq("active", true).Pluck[int64](ctx, "user_id")
	if err != nil {
		return err
	}
	users, err := model.Query[models.User]().WhereIn("id", append(ids, organization.OwnerID)).OrderBy("id").Get(ctx)
	if err != nil {
		return err
	}
	for _, user := range users {
		if user.ID == exceptUserID {
			continue
		}
		if err := MailUser(ctx, user, notice); err != nil {
			return err
		}
	}
	return nil
}
