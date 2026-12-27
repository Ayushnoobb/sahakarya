package mails

import "go.laravel.com/mail"

type ContactMessage struct{ Name, Email, Topic, Message string }

func (m ContactMessage) Build() mail.Message {
	notice := Notice{
		Kind: "contact.message", Label: "Contact form", Title: m.Topic + " from " + m.Name,
		Lines:    []string{m.Message},
		Details:  details(ScopeRow{"Name", m.Name}, ScopeRow{"Email", m.Email}, ScopeRow{"Topic", m.Topic}),
		Footnote: "Sent from the contact form on the Sahakarya website. Reply to this email to answer " + m.Name + ".",
	}
	return branded(mail.Message{Subject: "[Contact] " + notice.Title, ReplyTo: []mail.Address{mail.Addr(m.Email, m.Name)}, View: "mails.notice", Data: notice})
}
