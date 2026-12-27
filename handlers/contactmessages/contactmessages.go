package contactmessages

import (
	"strings"

	"app/mails"
	"app/services"
	"go.laravel.com/inertia"
	"go.laravel.com/mail"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

var topics = []string{"General question", "Product demo", "Support", "Partnership"}

type NewMessage struct {
	Name    string `json:"name"`
	Email   string `json:"email" transform:"lowercase"`
	Topic   string `json:"topic"`
	Message string `json:"message"`
	// Website is a honeypot: people never see it, bots fill it in.
	Website string `json:"website"`
}

func (f *NewMessage) Rules() validation.Rules {
	f.Name, f.Message = strings.TrimSpace(f.Name), strings.TrimSpace(f.Message)
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Topic, rule.Required, rule.In(topics...)),
		rule.Field(&f.Message, rule.Required, rule.Min(10), rule.Max(3000)),
	)
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Public/Contact", inertia.Props{"topics": topics})
}

func Store(r *web.Request) *web.Response {
	input, err := r.Validate[NewMessage]()
	if err != nil {
		return web.Fail(err)
	}
	if input.Website == "" {
		message := mails.ContactMessage{Name: input.Name, Email: input.Email, Topic: input.Topic, Message: input.Message}
		if err := mail.To(mail.Addr(services.From(r).ContactEmail)).Queue(r, message); err != nil {
			return web.Fail(err)
		}
	}
	inertia.Flash(r, "status", "Thanks — your message is on its way. We’ll reply by email.")
	return web.RedirectRoute("contact")
}
