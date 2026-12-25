package mails

import (
	"context"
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
	if len(email.ReplyTo) > 1 || len(email.Attachments) > 0 {
		return errors.New("mailtrap: this transport supports one reply-to address and attachment-free messages")
	}

	payload := struct {
		From    mailtrapAddress   `json:"from"`
		To      []mailtrapAddress `json:"to"`
		CC      []mailtrapAddress `json:"cc,omitempty"`
		BCC     []mailtrapAddress `json:"bcc,omitempty"`
		ReplyTo *mailtrapAddress  `json:"reply_to,omitempty"`
		Subject string            `json:"subject"`
		Text    string            `json:"text,omitempty"`
		HTML    string            `json:"html,omitempty"`
		Headers map[string]string `json:"headers,omitempty"`
	}{
		From:    mailtrapAddress{Email: email.From.Email, Name: email.From.Name},
		To:      mailtrapAddresses(email.To),
		CC:      mailtrapAddresses(email.CC),
		BCC:     mailtrapAddresses(email.BCC),
		Subject: email.Subject,
		Text:    email.Text,
		HTML:    email.HTML,
		Headers: email.Headers,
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
