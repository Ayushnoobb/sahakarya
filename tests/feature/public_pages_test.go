package feature_test

import (
	"net/url"
	"testing"

	"app/database/factories"
	"app/mails"
	"app/tests"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
)

func TestPublicPagesAreOpenToGuestsAndMembers(t *testing.T) {
	client := tests.New(t)
	client.Get("/").AssertOK().AssertInertia("Public/Home").AssertPropMissing("auth")
	client.Get("/features").AssertOK().AssertInertia("Public/Features")
	client.Get("/contact").AssertOK().AssertInertia("Public/Contact").AssertProp("topics.0", "General question")
	for _, document := range []string{"privacy", "terms", "cookies"} {
		client.Get("/legal/"+document).AssertOK().AssertInertia("Public/Legal").AssertProp("document", document)
	}
	client.Get("/legal/unknown").AssertNotFound()
	user := client.Create(factories.User)
	client.ActingAs(&user).Get("/").AssertOK().AssertInertia("Public/Home").AssertProp("auth.email", user.Email)
}

func TestContactFormEmailsTheTeamAndIgnoresBots(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{"CONTACT_EMAIL": "team@example.com"}))
	emails := mailtest.New(client)
	form := url.Values{"name": {"Maya"}, "email": {"Maya@Example.com"}, "topic": {"Product demo"}, "message": {"We would like a walkthrough for our team."}}

	client.From("/contact").Post("/contact", url.Values{"name": {"Maya"}, "email": {"nope"}, "topic": {"Other"}, "message": {"short"}}).AssertInvalid("email", "topic", "message")
	client.Post("/contact", form).AssertRedirect("/contact")
	emails.AssertQueued(func(m mails.ContactMessage, email mail.QueuedEmail) bool {
		return email.HasTo("team@example.com") && m.Email == "maya@example.com" && m.Topic == "Product demo"
	})

	form.Set("website", "https://spam.example")
	client.Post("/contact", form).AssertRedirect("/contact")
	emails.AssertQueuedTimes[mails.ContactMessage](1)
}

func TestOnlyPublicPagesAreOfferedToSearchEngines(t *testing.T) {
	client := tests.New(t)
	client.Get("/").AssertOK().
		AssertTitle("Sahakarya · Tasks, chat and HR in one workspace").
		AssertMeta("robots", "index, follow").
		AssertMeta("og:site_name", "Sahakarya").
		AssertLink("canonical", "http://example.com/").
		AssertSchema("WebSite").AssertSchema("Organization").AssertSchema("SoftwareApplication")
	client.Get("/features?utm_source=news").AssertOK().
		AssertTitle("Features: task boards, team chat, HR and payroll · Sahakarya").
		AssertLink("canonical", "http://example.com/features")
	client.Get("/legal/privacy").AssertTitle("Privacy policy · Sahakarya").AssertMeta("robots", "index, follow")
	client.Get("/login").AssertOK().AssertMeta("robots", "noindex, nofollow")

	client.Get("/sitemap.xml").AssertOK().AssertSeeHTML("<loc>http://example.com/features</loc>").AssertDontSee("/login")
	client.Get("/robots.txt").AssertOK().AssertSee("Disallow: /teams/").AssertSee("Sitemap: http://example.com/sitemap.xml")
}
