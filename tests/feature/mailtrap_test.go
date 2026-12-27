package feature_test

import (
	"fmt"
	"net/http"
	"strings"
	"testing"

	"app/mails"
	"app/tests"
	"go.laravel.com/httpclienttest"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mail"
)

func TestMailtrapSendsTaskNotificationsOverHTTPS(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{
		"MAIL_MAILER":       "mailtrap",
		"MAILTRAP_API_KEY":  "test-token",
		"MAIL_FROM_ADDRESS": "notifications@example.com",
	}))
	const endpoint = "https://send.api.mailtrap.io/api/send"
	api := httpclienttest.New(client).
		Respond(endpoint, httpclienttest.Text(`{"success":true,"message_ids":["test-message"]}`)).
		PreventStrayRequests()

	err := mail.To(mail.Addr("recipient@example.com", "Recipient")).Send(client.Context(), mails.TaskNotification{
		Title: "Task assigned",
		Body:  "Review the deployment",
		URL:   "https://tasks.example.com/projects/1",
	})
	if err != nil {
		t.Fatal(err)
	}

	api.AssertSentCount(1)
	api.AssertSent(func(req *httpclienttest.Request) bool {
		body := req.Data()
		from, _ := body["from"].(map[string]any)
		to, _ := body["to"].([]any)
		if len(to) != 1 {
			return false
		}
		recipient, _ := to[0].(map[string]any)
		files, _ := body["attachments"].([]any)
		if len(files) != 1 {
			return false
		}
		logo, _ := files[0].(map[string]any)
		return req.Method == http.MethodPost && req.URL == endpoint &&
			req.HasHeader("Authorization", "Bearer test-token") &&
			from["email"] == "notifications@example.com" &&
			recipient["email"] == "recipient@example.com" &&
			recipient["name"] == "Recipient" &&
			body["subject"] == "Task assigned" &&
			logo["disposition"] == "inline" && logo["content_id"] == "brand" && logo["type"] == "image/png" &&
			strings.Contains(fmt.Sprint(body["html"]), `src="cid:brand"`) &&
			strings.Contains(fmt.Sprint(body["text"]), "Review the deployment") &&
			strings.Contains(fmt.Sprint(body["text"]), "https://tasks.example.com/projects/1") &&
			strings.Contains(fmt.Sprint(body["html"]), "Review the deployment")
	})
}
