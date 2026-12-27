package registrations

import (
	"app/actions"
	"app/handlers/registrationcodes"
	"app/handlers/teamjoins"
	"app/internal/identity"
	"app/internal/identity/application"
	"app/internal/identity/domain"
	"app/mails"
	"app/models"
	"app/services"
	"context"
	"errors"
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"net/http"
	"strings"
)

type RegisterInput struct {
	Name                 string `json:"name"`
	Email                string `json:"email" transform:"lowercase"`
	Password             string `json:"password"`
	PasswordConfirmation string `json:"password_confirmation"`
	WorkspaceMode        string `json:"workspace_mode"`
	VerificationCode     string `json:"verification_code"`
}

func (f *RegisterInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.PasswordConfirmation, rule.Required, rule.Same(&f.Password)),
		rule.Field(&f.WorkspaceMode, rule.In(identity.IndividualWorkspace, identity.OrganizationWorkspace)),
	)
}

type UserResponse struct {
	ID    int64  `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[RegisterInput]()
	if err != nil {
		return web.Fail(err)
	}
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	if input.WorkspaceMode == "" {
		input.WorkspaceMode = identity.IndividualWorkspace
	}
	registered, err := model.Query[models.User]().WhereEq("email", input.Email).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if registered {
		var fields validation.Errors
		fields.Add("email", "This email address is already registered.")
		return web.InvalidErrors(fields)
	}
	invited, err := invitedByEmail(r, input.Email)
	if err != nil {
		return web.Fail(err)
	}
	if invited {
		input.WorkspaceMode = identity.IndividualWorkspace
	} else {
		verified, err := registrationcodes.Consume(r, input.Email, input.VerificationCode)
		if err != nil {
			return web.Fail(err)
		}
		if !verified {
			var fields validation.Errors
			fields.Add("verification_code", "Enter the valid six-digit code sent to this email, or request a new one.")
			return web.InvalidErrors(fields)
		}
	}
	var joinedTeamID int64
	user, err := db.TransactionValue(r, func(ctx context.Context) (domain.User, error) {
		user, err := services.From(ctx).Registration.Register(ctx, application.RegisterInput{
			Name: input.Name, Email: input.Email, Password: input.Password,
		})
		if err != nil {
			return user, err
		}
		if _, err := model.Query[models.User]().WhereEq("id", user.ID).Update(ctx, db.Values{
			"email_verified_at": date.Now(ctx), "workspace_mode": input.WorkspaceMode,
		}); err != nil {
			return user, err
		}
		welcome := mails.Welcome(user.Name, urls.To(ctx, "/dashboard"))
		if err := mail.To(mail.Addr(user.Email, user.Name)).Queue(ctx, welcome); err != nil {
			return user, err
		}
		if r.HasSession() {
			if token, ok := r.Session().Value[string]("pending_invitation"); ok {
				team, err := actions.AcceptInvitation(ctx, &models.User{ID: user.ID, Email: user.Email}, token)
				if err != nil {
					return user, err
				}
				joinedTeamID = team.ID
			} else if code, ok := r.Session().Value[string](teamjoins.PendingCode); ok {
				team, err := actions.JoinTeam(ctx, user.ID, code)
				var stale *web.InputError
				if err != nil && !errors.As(err, &stale) {
					return user, err
				}
				joinedTeamID = team.ID
			}
		}
		return user, nil
	})
	if err != nil {
		var invalid validation.Errors
		var inputError *domain.InvalidInput
		switch {
		case errors.Is(err, domain.ErrEmailTaken):
			invalid.Add("email", "This email address is already registered.")
		case errors.As(err, &inputError):
			invalid.Add(inputError.Field, inputError.Message)
		default:
			return web.Fail(err)
		}
		return web.InvalidErrors(invalid)
	}
	if r.HasSession() {
		record, err := model.Find[models.User](r, user.ID)
		if err != nil {
			return web.Fail(err)
		}
		if err := auth.Login(r, &record, false); err != nil {
			return web.Fail(err)
		}
		r.Session().Forget("pending_invitation")
		r.Session().Forget(teamjoins.PendingCode)
		if joinedTeamID != 0 {
			r.Session().Put("current_team_id", joinedTeamID)
			return web.RedirectRoute("dashboard")
		}
		if input.WorkspaceMode == identity.OrganizationWorkspace {
			return auth.RedirectIntendedRoute("organizations.index")
		}
		return auth.RedirectIntended("/teams/new")
	}
	return web.JSON(UserResponse{ID: user.ID, Name: user.Name, Email: user.Email}).WithStatus(http.StatusCreated)
}

// The invitation link only ever reaches the invited inbox, so opening it proves the address
// just as a verification code would.
func invitedByEmail(r *web.Request, email string) (bool, error) {
	if !r.HasSession() {
		return false, nil
	}
	token, ok := r.Session().Value[string]("pending_invitation")
	if !ok {
		return false, nil
	}
	invitation, open, err := actions.OpenInvitation(r, token)
	return open && strings.EqualFold(invitation.Email, email), err
}
