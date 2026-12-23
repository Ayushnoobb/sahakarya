package registrations

import (
	"app/actions"
	"app/internal/identity/application"
	"app/internal/identity/domain"
	"app/models"
	"app/services"
	"context"
	"errors"
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"net/http"
)

type RegisterInput struct {
	Name                 string `json:"name"`
	Email                string `json:"email" transform:"lowercase"`
	Password             string `json:"password"`
	PasswordConfirmation string `json:"password_confirmation"`
}

func (f *RegisterInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.PasswordConfirmation, rule.Required, rule.Same(&f.Password)),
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
	var joinedTeamID int64
	user, err := db.TransactionValue(r, func(ctx context.Context) (domain.User, error) {
		user, err := services.From(ctx).Registration.Register(ctx, application.RegisterInput{
			Name: input.Name, Email: input.Email, Password: input.Password,
		})
		if err != nil {
			return user, err
		}
		if r.HasSession() {
			if token, ok := r.Session().Value[string]("pending_invitation"); ok {
				team, err := actions.AcceptInvitation(ctx, &models.User{ID: user.ID, Email: user.Email}, token)
				if err != nil {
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
		if joinedTeamID != 0 {
			r.Session().Put("current_team_id", joinedTeamID)
			return web.RedirectRoute("dashboard")
		}
		return web.Redirect("/teams/new")
	}
	return web.JSON(UserResponse{ID: user.ID, Name: user.Name, Email: user.Email}).WithStatus(http.StatusCreated)
}
