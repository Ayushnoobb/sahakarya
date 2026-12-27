package registrationcodes

import (
	"context"
	"crypto/rand"
	"fmt"
	"math/big"
	"strings"
	"time"

	"app/mails"
	"app/models"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

const (
	codeLifetime = 10 * time.Minute
	resendDelay  = time.Minute
	maxAttempts  = 5
)

type Input struct {
	Email string `json:"email"`
}

func (f *Input) Rules() validation.Rules {
	f.Email = strings.ToLower(strings.TrimSpace(f.Email))
	return validation.For(f, rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)))
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[Input]()
	if err != nil {
		return web.Fail(err)
	}
	registered, err := model.Query[models.User]().WhereEq("email", input.Email).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if !registered {
		if err := sendCode(r, input.Email); err != nil {
			return web.Fail(err)
		}
	}
	return web.JSON(map[string]string{"message": "If the address is available, a verification code will arrive shortly."})
}

func sendCode(ctx context.Context, email string) error {
	return db.Transaction(ctx, func(ctx context.Context) error {
		now := date.Now(ctx)
		_, err := db.Table("registration_codes").InsertOrIgnore(ctx, db.Values{
			"email": email, "code_hash": "", "expires_at": now, "attempts": 0, "created_at": now, "updated_at": now,
		})
		if err != nil {
			return err
		}
		challenge, err := model.Query[models.RegistrationCode]().WhereEq("email", email).LockForUpdate().First(ctx)
		if err != nil {
			return err
		}
		if challenge.SentAt != nil && now.Before(challenge.SentAt.Add(resendDelay)) {
			return nil
		}

		number, err := rand.Int(rand.Reader, big.NewInt(1000000))
		if err != nil {
			return err
		}
		code := fmt.Sprintf("%06d", number.Int64())
		digest, err := hash.Make(ctx, code)
		if err != nil {
			return err
		}
		challenge.CodeHash, challenge.ExpiresAt, challenge.SentAt, challenge.Attempts = digest, now.Add(codeLifetime), &now, 0
		if err := model.Save(ctx, &challenge); err != nil {
			return err
		}
		return mail.To(mail.Addr(email)).Queue(ctx, mails.RegistrationCode{Code: code})
	})
}

func Consume(ctx context.Context, email, code string) (bool, error) {
	if len(code) != 6 || strings.IndexFunc(code, func(r rune) bool { return r < '0' || r > '9' }) >= 0 {
		return false, nil
	}
	return db.TransactionValue(ctx, func(ctx context.Context) (bool, error) {
		challenge, err := model.Query[models.RegistrationCode]().WhereEq("email", email).LockForUpdate().First(ctx)
		if db.IsNotFound(err) {
			return false, nil
		}
		if err != nil {
			return false, err
		}
		if challenge.CodeHash == "" || challenge.Attempts >= maxAttempts || !challenge.ExpiresAt.After(date.Now(ctx)) {
			return false, nil
		}
		if !hash.Check(code, challenge.CodeHash) {
			challenge.Attempts++
			return false, model.Save(ctx, &challenge)
		}
		challenge.CodeHash = ""
		return true, model.Save(ctx, &challenge)
	})
}
