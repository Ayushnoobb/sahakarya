package mails

import "go.laravel.com/mail"

type TaskNotification struct {
	Kind, Title, Body, URL string
	Scope                  Scope
}

func (m TaskNotification) Label() string {
	switch m.Kind {
	case "assigned":
		return "Task assigned"
	case "due":
		return "Due soon"
	case "moved":
		return "Task moved"
	case "completed":
		return "Task completed"
	case "mentioned":
		return "Mention"
	case "commented":
		return "New comment"
	}
	return "Task update"
}

func (m TaskNotification) Build() mail.Message {
	return branded(mail.Message{Subject: m.Scope.subjectPrefix() + m.Title, View: "mails.task-notification", Data: m})
}
