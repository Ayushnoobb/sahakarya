package mails

import (
	"fmt"
	"go.laravel.com/mail"
)

type TeamInvitation struct{ TeamName, URL string }

func (m TeamInvitation) Build() mail.Message {
	return mail.Message{Subject: "You're invited to " + m.TeamName, Text: fmt.Sprintf("Join %s using this invitation:\n\n%s\n\nSign in with this email address, or create an account to accept the invitation in the same flow. This invitation expires in seven days.\n\nIf you weren't expecting this invitation, you can ignore it.", m.TeamName, m.URL)}
}
