package mails

import (
	_ "embed"

	"go.laravel.com/mail"
)

//go:embed brand-mark.png
var brandMark []byte

// branded attaches the logo that the mail layout shows by content ID. Mail
// clients don't render inline SVG, and a hosted image wouldn't load from a
// private or local APP_URL.
func branded(message mail.Message) mail.Message {
	message.Inline = map[string]mail.Attachment{"brand": mail.AttachData(brandMark, "sahakarya.png")}
	return message
}
