package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"
	"time"

	"app/actions"
	"app/database/factories"
	"app/mails"
	"app/models"
	"app/tests"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
)

func TestTeamOnboardingAndSwitching(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	browser := client.ActingAs(&user)
	browser.Get("/dashboard").AssertRedirect("/teams/new")
	browser.Get("/teams/new").AssertOK().AssertInertia("Teams/Create")
	browser.Post("/teams", url.Values{"name": {"Design"}}).AssertRedirect("/dashboard")
	first, err := model.Query[models.Team]().WhereEq("name", "Design").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseHas("team_memberships", db.Values{"team_id": first.ID, "user_id": user.ID})
	browser.Get("/dashboard").AssertInertia("Dashboard").AssertProp("team.name", "Design").AssertProp("canInvite", true).AssertProp("teamCode", first.Code).AssertPropMissing("team.code").AssertPropMissing("members.0.password")
	browser.Post("/teams", url.Values{"name": {"Engineering"}}).AssertRedirect("/dashboard")
	browser.Get("/dashboard").AssertProp("team.name", "Engineering")
	browser.Put("/current-team", url.Values{"team_id": {fmt.Sprint(first.ID)}}).AssertRedirect("/dashboard")
	browser.Get("/dashboard").AssertProp("team.name", "Design").AssertProp("teams.1.name", "Engineering")
}

func TestJoiningByCodeIsIdempotentAndScoped(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Private team")
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&outsider).Put("/current-team", url.Values{"team_id": {fmt.Sprint(team.ID)}}).AssertStatus(404)
	browser := client.ActingAs(&member)
	browser.From("/teams/new").Post("/team-memberships", url.Values{"code": {"bad-code"}}).AssertInvalid("code")
	for range 2 {
		browser.Post("/team-memberships", url.Values{"code": {strings.ToLower(team.Code)}}).AssertRedirect("/dashboard")
	}
	client.AssertDatabaseCount("team_memberships", 2)
	browser.Get("/dashboard").AssertProp("team.name", team.Name).AssertProp("canInvite", false).AssertPropMissing("teamCode").AssertPropMissing("invitations")
	browser.Post(fmt.Sprintf("/teams/%d/invitations", team.ID), url.Values{"email": {"someone@example.com"}}).AssertStatus(403)
	client.ActingAs(&outsider).Post(fmt.Sprintf("/teams/%d/invitations", team.ID), url.Values{"email": {"someone@example.com"}}).AssertStatus(403)
}

func TestTeamInputsAndGuestAccess(t *testing.T) {
	client := tests.New(t)
	client.Get("/teams/new").AssertRedirect("/login")
	client.Post("/teams", url.Values{"name": {"Team"}}).AssertRedirect("/login")
	client.Post("/team-memberships", url.Values{"code": {"anything"}}).AssertRedirect("/login")
	client.Put("/current-team", url.Values{"team_id": {"1"}}).AssertRedirect("/login")
	user := client.Create(factories.User)
	browser := client.ActingAs(&user)
	browser.Post("/teams", url.Values{}).AssertInvalid("name")
	browser.Post("/teams", url.Values{"name": {strings.Repeat("a", 101)}}).AssertInvalid("name")
	browser.Post("/team-memberships", url.Values{}).AssertInvalid("code")
	browser.Put("/current-team", url.Values{}).AssertInvalid("team_id")
	for range 4 {
		browser.PostJSON("/team-memberships", map[string]string{"code": "invalid"}).AssertStatus(422)
	}
	browser.PostJSON("/team-memberships", map[string]string{"code": "invalid"}).AssertStatus(429)
	client.AssertDatabaseCount("teams", 0)
}

func TestOwnerQueuesInvitationAndExistingUserAccepts(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	owner := client.Create(factories.User)
	recipient := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Product")
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/invitations", team.ID)
	client.ActingAs(&owner).Post(path, url.Values{"email": {strings.ToUpper(recipient.Email)}, "role": {"guest"}}).AssertRedirect("/dashboard")
	var invitationURL string
	emails.AssertQueued(func(m mails.TeamInvitation, email mail.QueuedEmail) bool {
		invitationURL = m.URL
		return m.TeamName == team.Name && m.InviterName == owner.Name && m.Scope == (mails.Scope{Workspace: team.Name}) && email.HasTo(recipient.Email)
	})
	parsed, err := url.Parse(invitationURL)
	if err != nil {
		t.Fatal(err)
	}
	token := strings.TrimPrefix(parsed.Path, "/invitations/")
	invitation, err := actions.FindInvitation(client.Context(), token)
	if err != nil {
		t.Fatal(err)
	}
	if invitation.TokenHash == token {
		t.Fatal("invitation token stored in plaintext")
	}
	browser := client.NewBrowser()
	browser.Get(parsed.Path).AssertRedirect("/login").AssertSessionHas("pending_invitation", token)
	browser.Get("/login").AssertProp("invitation.email", recipient.Email).AssertProp("invitation.teamName", team.Name).AssertProp("invitation.registered", true)
	browser.Post("/login", url.Values{"email": {recipient.Email}, "password": {"password"}}).AssertRedirect("/dashboard").AssertSessionMissing("pending_invitation")
	browser.Get("/dashboard").AssertProp("team.name", "Product")
	browser.Post(parsed.Path+"/accept", nil).AssertRedirect("/dashboard")
	client.AssertDatabaseCount("team_memberships", 2)
	client.AssertDatabaseHas("team_memberships", db.Values{"team_id": team.ID, "user_id": recipient.ID, "role": "guest"})
	updated, err := actions.FindInvitation(client.Context(), token)
	if err != nil || updated.AcceptedAt == nil {
		t.Fatalf("invitation not accepted: %v", err)
	}
	browser.Post("/logout", nil).AssertRedirect("/login").AssertGuest()
	browser.Get("/dashboard").AssertRedirect("/login")
}

func TestInvitationRegistrationCreatesAccountAndMembershipTogether(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	owner := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Invited team")
	if err != nil {
		t.Fatal(err)
	}
	token, digest := actions.NewInvitationToken()
	invitation := models.TeamInvitation{TeamID: team.ID, Email: "test@example.com", TokenHash: digest, ExpiresAt: date.Now(client.Context()).Add(time.Hour)}
	if err := model.Create(client.Context(), &invitation); err != nil {
		t.Fatal(err)
	}
	client.Get("/invitations/" + token).AssertRedirect("/login")
	wrong := registrationInput()
	wrong["email"] = "wrong@example.com"
	client.From("/login").PostJSON("/register", verifiedRegistrationInput(t, client, emails, wrong)).AssertStatus(422).AssertInvalid("email").AssertGuest()
	client.AssertDatabaseCount("users", 1)
	client.AssertDatabaseCount("team_memberships", 1)
	client.Get("/login").AssertProp("invitation.registered", false)
	client.PostJSON("/register", registrationInput()).AssertRedirect("/dashboard").AssertAuthenticated().AssertSessionMissing("pending_invitation")
	client.AssertDatabaseCount("users", 2)
	client.AssertDatabaseCount("team_memberships", 2)
	client.Get("/dashboard").AssertProp("team.name", "Invited team")
}

func TestInvitationExpiryAndWrongAccount(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	recipient := client.Create(factories.User)
	wrong := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	token, digest := actions.NewInvitationToken()
	invitation := models.TeamInvitation{TeamID: team.ID, Email: recipient.Email, TokenHash: digest, ExpiresAt: date.Now(client.Context()).Add(time.Hour)}
	if err := model.Create(client.Context(), &invitation); err != nil {
		t.Fatal(err)
	}
	path := "/invitations/" + token
	client.ActingAs(&wrong).Post(path+"/accept", nil).AssertInvalid("email")
	client.Get("/invitations/invalid").AssertStatus(404)
	client.ActingAs(&recipient).Post("/invitations/invalid/accept", nil).AssertInvalid("invitation")
	client.Travel(2 * time.Hour)
	client.Get(path).AssertInertia("Invitations/Show").AssertProp("expired", true)
	client.ActingAs(&recipient).Post(path+"/accept", nil).AssertInvalid("invitation")
	client.AssertDatabaseCount("team_memberships", 1)
}

func TestResendingInvitationInvalidatesOldLink(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	owner := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Team")
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/invitations", team.ID)
	browser := client.ActingAs(&owner)
	browser.Post(path, url.Values{"email": {"bad"}}).AssertInvalid("email")
	browser.Post(path, url.Values{"email": {owner.Email}}).AssertInvalid("email")
	browser.Post(path, url.Values{"email": {"invitee@example.com"}, "role": {"guest"}}).AssertRedirect("/dashboard")
	var oldURL string
	emails.AssertQueued(func(m mails.TeamInvitation, _ mail.QueuedEmail) bool { oldURL = m.URL; return true })
	browser.Post(path, url.Values{"email": {"invitee@example.com"}}).AssertRedirect("/dashboard")
	client.AssertDatabaseCount("team_invitations", 1)
	client.AssertDatabaseHas("team_invitations", db.Values{"team_id": team.ID, "email": "invitee@example.com", "role": "guest"})
	parsed, err := url.Parse(oldURL)
	if err != nil {
		t.Fatal(err)
	}
	client.Get(parsed.Path).AssertStatus(404)
}

func TestOrdinaryWebRegistrationStartsTeamOnboarding(t *testing.T) {
	client := tests.New(t)
	client.PostJSON("/register", verifiedRegistrationInput(t, client, mailtest.New(client), registrationInput())).AssertRedirect("/teams/new").AssertAuthenticated()
	client.Get("/dashboard").AssertRedirect("/teams/new")
	client.Get("/teams/new").AssertInertia("Teams/Create")
}

func TestJoinLinkAddsSignedInMembersImmediately(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	member := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Linked team")
	if err != nil {
		t.Fatal(err)
	}
	link := "/join/" + strings.ToLower(team.Code)
	client.ActingAs(&owner).Get("/dashboard").AssertProp("joinLink", "http://example.com"+link)
	browser := client.ActingAs(&member)
	for range 2 {
		browser.Get(link).AssertRedirect("/dashboard")
	}
	client.AssertDatabaseCount("team_memberships", 2)
	browser.Get("/dashboard").AssertProp("team.name", "Linked team").AssertPropMissing("joinLink")
	browser.Get("/join/not-a-code").AssertStatus(404)
}

func TestJoinLinkCarriesGuestsThroughRegistrationAndLogin(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Linked team")
	if err != nil {
		t.Fatal(err)
	}
	link := "/join/" + team.Code
	client.Get(link).AssertRedirect("/login")
	client.Get("/login").AssertInertia("Welcome").AssertProp("joining.teamName", "Linked team")
	client.PostJSON("/register", verifiedRegistrationInput(t, client, mailtest.New(client), registrationInput())).AssertRedirect("/dashboard").AssertAuthenticated().AssertSessionMissing("pending_team_code")
	client.AssertDatabaseCount("team_memberships", 2)
	client.Get("/dashboard").AssertProp("team.name", "Linked team")

	returning := tests.New(t)
	existing := returning.Create(factories.User)
	other, err := actions.CreateTeam(returning.Context(), existing.ID, "Second team")
	if err != nil {
		t.Fatal(err)
	}
	guest := returning.Create(factories.User)
	returning.Get("/join/" + other.Code).AssertRedirect("/login")
	returning.Post("/login", url.Values{"email": {guest.Email}, "password": {"password"}}).AssertRedirect("/join/" + other.Code)
	returning.Get("/join/" + other.Code).AssertRedirect("/dashboard").AssertSessionMissing("pending_team_code")
	returning.AssertDatabaseHas("team_memberships", db.Values{"team_id": other.ID, "user_id": guest.ID})
}
