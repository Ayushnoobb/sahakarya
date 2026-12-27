package mails

import "go.laravel.com/mail"

type PasswordReset struct {
	Name, URL string
	Minutes   int
}

func (m PasswordReset) Build() mail.Message {
	return branded(mail.Message{Subject: "Reset your Sahakarya password", View: "mails.password-reset", Data: m})
}
