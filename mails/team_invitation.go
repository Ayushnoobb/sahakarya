package mails

import "go.laravel.com/mail"

type TeamInvitation struct {
	TeamName, InviterName, URL string
	Scope                      Scope
}

func (m TeamInvitation) Intro() string {
	team := m.TeamName
	if m.Scope.Organization != "" {
		team += " at " + m.Scope.Organization
	}
	if m.InviterName == "" {
		return "You’ve been invited to work with " + team + " on Sahakarya."
	}
	return m.InviterName + " invited you to work with " + team + " on Sahakarya."
}

func (m TeamInvitation) Build() mail.Message {
	subject := "You're invited to " + m.TeamName
	if m.Scope.Organization != "" {
		subject += " · " + m.Scope.Organization
	}
	return branded(mail.Message{Subject: subject, View: "mails.team-invitation", Data: m})
}
