package mails

import (
	"context"
	"encoding/base64"
	"encoding/json/v2"
	"errors"
	"fmt"
	"time"

	"go.laravel.com/httpclient"
	"go.laravel.com/mail"
)

type Mailtrap struct {
	Key string
}

type mailtrapAddress struct {
	Email string `json:"email"`
	Name  string `json:"name,omitempty"`
}

type mailtrapAttachment struct {
	Content     string `json:"content"`
	Filename    string `json:"filename"`
	Type        string `json:"type,omitempty"`
	Disposition string `json:"disposition"`
	ContentID   string `json:"content_id,omitempty"`
}

func mailtrapAddresses(addresses []mail.Address) []mailtrapAddress {
	result := make([]mailtrapAddress, len(addresses))
	for i, address := range addresses {
		result[i] = mailtrapAddress{Email: address.Email, Name: address.Name}
	}
	return result
}

func (m Mailtrap) Send(ctx context.Context, email *mail.Email) error {
	if m.Key == "" {
		return errors.New("mailtrap: set MAILTRAP_API_KEY")
	}
	if len(email.ReplyTo) > 1 {
		return errors.New("mailtrap: this transport supports one reply-to address")
	}
	attachments := make([]mailtrapAttachment, 0, len(email.Attachments))
	for _, attachment := range email.Attachments {
		data, err := attachment.Read(ctx)
		if err != nil {
			return fmt.Errorf("mailtrap: read attachment: %w", err)
		}
		file := mailtrapAttachment{
			Content: base64.StdEncoding.EncodeToString(data), Filename: attachment.Name(),
			Type: attachment.ContentType(), Disposition: "attachment",
		}
		if id := attachment.ContentID(); id != "" {
			file.Disposition, file.ContentID = "inline", id
		}
		attachments = append(attachments, file)
	}

	payload := struct {
		From    mailtrapAddress      `json:"from"`
		To      []mailtrapAddress    `json:"to"`
		CC      []mailtrapAddress    `json:"cc,omitempty"`
		BCC     []mailtrapAddress    `json:"bcc,omitempty"`
		ReplyTo *mailtrapAddress     `json:"reply_to,omitempty"`
		Subject string               `json:"subject"`
		Text    string               `json:"text,omitempty"`
		HTML    string               `json:"html,omitempty"`
		Headers map[string]string    `json:"headers,omitempty"`
		Files   []mailtrapAttachment `json:"attachments,omitempty"`
	}{
		From:    mailtrapAddress{Email: email.From.Email, Name: email.From.Name},
		To:      mailtrapAddresses(email.To),
		CC:      mailtrapAddresses(email.CC),
		BCC:     mailtrapAddresses(email.BCC),
		Subject: email.Subject,
		Text:    email.Text,
		HTML:    email.HTML,
		Headers: email.Headers,
		Files:   attachments,
	}
	if len(email.ReplyTo) == 1 {
		payload.ReplyTo = &mailtrapAddress{Email: email.ReplyTo[0].Email, Name: email.ReplyTo[0].Name}
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("mailtrap: encode email: %w", err)
	}
	response, err := httpclient.Token(m.Key).Timeout(30*time.Second).
		Body(body, "application/json").Post(ctx, "https://send.api.mailtrap.io/api/send")
	if err != nil {
		return fmt.Errorf("mailtrap: send email: %w", err)
	}
	if !response.Successful() {
		return &mail.RejectedError{Provider: "Mailtrap", Status: response.Status, Err: fmt.Errorf("mailtrap: email rejected with HTTP %d", response.Status)}
	}
	var result struct {
		Success bool `json:"success"`
	}
	if err := json.Unmarshal(response.Body, &result); err != nil {
		return fmt.Errorf("mailtrap: decode send response: %w", err)
	}
	if !result.Success {
		return errors.New("mailtrap: email was not accepted")
	}
	return nil
}
