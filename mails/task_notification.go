package mails

import (
	"fmt"
	"go.laravel.com/mail"
)

type TaskNotification struct{ Title, Body, URL string }

func (m TaskNotification) Build() mail.Message {
	return mail.Message{Subject: m.Title, Text: fmt.Sprintf("%s\n\nView task:\n%s\n\nSahakarya", m.Body, m.URL)}
}
