package mails

import "go.laravel.com/mail"

type RegistrationCode struct {
	Code string
}

func (m RegistrationCode) Build() mail.Message {
	return branded(mail.Message{Subject: "Verify your Sahakarya email", View: "mails.registration-code", Data: m})
}
