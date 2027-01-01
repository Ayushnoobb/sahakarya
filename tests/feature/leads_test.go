package feature_test

import (
	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"
)

// branchOf makes a workspace inside an organization, the only kind that has leads and expenses.
func branchOf(t *testing.T, client *laraveltest.Client, owner models.User, name string) models.Team {
	t.Helper()
	organization := models.Organization{Name: name + " Group", OwnerID: owner.ID}
	if err := model.Create(client.Context(), &organization); err != nil {
		t.Fatal(err)
	}
	team, err := actions.CreateOrganizationTeam(client.Context(), organization, name)
	if err != nil {
		t.Fatal(err)
	}
	return team
}

func TestLeadsAndExpensesAreOnlyForOrganizationWorkspaces(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	team, err := actions.CreateTeam(client.Context(), owner.ID, "Personal")
	if err != nil {
		t.Fatal(err)
	}
	browser := client.ActingAs(&owner)
	for _, page := range []string{"leads", "transactions", "transaction-overview"} {
		browser.Get(fmt.Sprintf("/teams/%d/%s", team.ID, page)).AssertStatus(404)
	}
	browser.Post(fmt.Sprintf("/teams/%d/transactions", team.ID), url.Values{"title": {"Rent"}}).AssertStatus(404)
	browser.Post(fmt.Sprintf("/teams/%d/lead-stages", team.ID), url.Values{"name": {"Partner"}}).AssertStatus(404)
	client.AssertDatabaseCount("lead_stages", 0)
}

func TestLeadsMoveThroughStagesAndStepsTheTeamShapes(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team := branchOf(t, client, owner, "Sales")
	otherTeam := branchOf(t, client, outsider, "Other")
	foreign, err := actions.LeadStages(client.Context(), otherTeam.ID)
	if err != nil {
		t.Fatal(err)
	}
	base := fmt.Sprintf("/teams/%d", team.ID)
	browser := client.ActingAs(&owner)

	client.ActingAs(&outsider).Get(base + "/leads").AssertStatus(404)
	stages, err := actions.LeadStages(client.Context(), team.ID)
	if err != nil {
		t.Fatal(err)
	}
	lead0, opportunity := stages[0], stages[1]
	page := func(stage models.LeadStage) string { return fmt.Sprintf("%s/lead-stages/%d", base, stage.ID) }
	browser.Get(base + "/leads").AssertRedirect(page(lead0))
	browser.Get(page(lead0)).AssertOK().AssertInertia("LeadStages/Show").AssertProp("stage.name", "Lead").
		AssertProp("stages.0.steps.0.name", "New").AssertProp("stages.1.name", "Opportunity").AssertPropMissing("leads.0")
	client.ActingAs(&outsider).Get(page(lead0)).AssertStatus(404)
	browser.Get(fmt.Sprintf("%s/lead-stages/%d", base, foreign[0].ID)).AssertStatus(404)

	browser.Post(base+"/leads", url.Values{"name": {" "}, "priority": {"invented"}, "email": {"nope"}}).
		AssertInvalid("name", "lead_step_id", "priority", "email")
	browser.Post(base+"/leads", url.Values{"name": {"Maya Rai"}, "priority": {"high"}, "lead_step_id": {fmt.Sprint(foreign[0].Steps[0].ID)}}).
		AssertInvalid("lead_step_id")
	browser.Post(base+"/leads", url.Values{
		"name": {"Maya Rai"}, "company": {"Himal Traders"}, "email": {"maya@example.test"}, "value": {"250000"},
		"priority": {"high"}, "lead_step_id": {fmt.Sprint(lead0.Steps[0].ID)}, "owner_id": {fmt.Sprint(owner.ID)}, "expected_close": {"2027-02-01"},
	}).AssertRedirect(page(lead0))
	lead, err := model.Query[models.Lead]().WhereEq("team_id", team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("%s/leads/%d", base, lead.ID)
	client.AssertDatabaseHas("leads", db.Values{"id": lead.ID, "company": "Himal Traders", "value": 250000, "owner_id": owner.ID, "created_by": owner.ID})

	board, detail := browser.From(base+"/leads"), browser.From(path)
	board.Put(path+"/stage", url.Values{"lead_step_id": {fmt.Sprint(lead0.Steps[1].ID)}}).AssertRedirect(base + "/leads")
	client.AssertDatabaseHas("leads", db.Values{"id": lead.ID, "lead_step_id": lead0.Steps[1].ID})
	board.Put(path+"/stage", url.Values{"lead_step_id": {fmt.Sprint(foreign[0].Steps[0].ID)}}).AssertStatus(404)
	detail.Put(path+"/stage", url.Values{"lead_stage_id": {fmt.Sprint(opportunity.ID)}}).AssertRedirect(path)
	client.AssertDatabaseHas("leads", db.Values{"id": lead.ID, "lead_step_id": opportunity.Steps[0].ID})
	browser.Get(page(lead0)).AssertPropMissing("leads.0").AssertProp(fmt.Sprintf("summary.%d.value", opportunity.Steps[0].ID), 250000)
	browser.Get(page(opportunity)).AssertProp("leads.0.name", "Maya Rai")
	detail.Post(path+"/notes", url.Values{"body": {"Asked for a revised quote."}}).AssertRedirect(path)
	browser.Get(path).AssertOK().AssertInertia("Leads/Show").AssertProp("lead.name", "Maya Rai").
		AssertProp("activities.0.detail", "Asked for a revised quote.").AssertProp("activities.1.detail", "moved this to Opportunity · Proposal").
		AssertProp("navigationLeadStages.1.name", "Opportunity")

	browser.Put(path, url.Values{"name": {"Maya Rai"}, "priority": {"low"}, "lead_step_id": {fmt.Sprint(opportunity.Steps[0].ID)}}).AssertRedirect(path)
	client.AssertDatabaseHas("leads", db.Values{"id": lead.ID, "priority": "low", "company": "", "value": 0, "owner_id": nil})

	board.Post(base+"/lead-stages", url.Values{"name": {"Partner"}}).AssertRedirect(base + "/leads")
	board.Post(base+"/lead-stages", url.Values{"name": {"Partner"}}).AssertInvalid("name")
	added, err := model.Query[models.LeadStage]().WhereEq("team_id", team.ID).WhereEq("name", "Partner").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseHas("lead_steps", db.Values{"lead_stage_id": added.ID, "name": "New"})
	steps := fmt.Sprintf("%s/lead-stages/%d/steps", base, added.ID)
	board.Post(steps, url.Values{"name": {"Agreement signed"}, "color": {"#22C55E"}}).AssertRedirect(base + "/leads")
	board.Post(steps, url.Values{"name": {"Agreement signed"}, "color": {"red"}}).AssertInvalid("color")
	signed, err := model.Query[models.LeadStep]().WhereEq("lead_stage_id", added.ID).WhereEq("name", "Agreement signed").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	first, err := actions.FirstLeadStep(client.Context(), added.ID)
	if err != nil {
		t.Fatal(err)
	}
	board.Put(fmt.Sprintf("%s/lead-stages/%d/step-order", base, added.ID), url.Values{"ids[]": {fmt.Sprint(signed.ID), fmt.Sprint(first.ID)}}).AssertRedirect(base + "/leads")
	order := url.Values{"ids[]": {fmt.Sprint(added.ID)}}
	for _, stage := range stages {
		order.Add("ids[]", fmt.Sprint(stage.ID))
	}
	board.Put(base+"/lead-stage-order", order).AssertRedirect(base + "/leads")
	browser.Get(page(added)).AssertProp("stages.0.name", "Partner").AssertProp("stages.0.steps.0.name", "Agreement signed").AssertProp("stages.1.name", "Lead")
	board.Put(base+"/lead-stage-order", url.Values{"ids[]": {fmt.Sprint(added.ID)}}).AssertStatus(404)

	board.Delete(fmt.Sprintf("%s/lead-stages/%d/steps/%d", base, opportunity.ID, opportunity.Steps[0].ID)).AssertRedirect(base + "/leads")
	client.AssertDatabaseHas("leads", db.Values{"id": lead.ID, "lead_step_id": opportunity.Steps[1].ID})
	board.Delete(fmt.Sprintf("%s/lead-stages/%d/steps/%d", base, added.ID, first.ID)).AssertRedirect(base + "/leads")
	board.Delete(fmt.Sprintf("%s/lead-stages/%d/steps/%d", base, added.ID, signed.ID)).AssertInvalid("step")
	board.Delete(page(opportunity)).AssertRedirect(page(added))
	client.AssertDatabaseHas("leads", db.Values{"id": lead.ID, "lead_step_id": signed.ID})
	client.AssertDatabaseMissing("lead_stages", db.Values{"id": opportunity.ID})
}

func TestLeadDocumentsStayInsideTheTeam(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("local"))
	owner := client.Create(factories.User)
	guest := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team := branchOf(t, client, owner, "Sales")
	if err := model.Create(client.Context(), &models.TeamMembership{TeamID: team.ID, UserID: guest.ID, Role: models.TeamGuest}); err != nil {
		t.Fatal(err)
	}
	stages, err := actions.LeadStages(client.Context(), team.ID)
	if err != nil {
		t.Fatal(err)
	}
	lead := models.Lead{TeamID: team.ID, LeadStepID: stages[0].Steps[0].ID, Name: "Maya Rai", Priority: "medium"}
	if err := model.Create(client.Context(), &lead); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/teams/%d/leads/%d", team.ID, lead.ID)
	browser := client.ActingAs(&owner).From(path)

	browser.Upload(path+"/documents", nil, webtest.FakeFile("file", "notes.bin", 4)).AssertInvalid("file")
	browser.Upload(path+"/documents", nil, webtest.FakeImage("file", "quote.png", 20, 20)).AssertRedirect(path)
	document, err := model.Query[models.LeadDocument]().WhereEq("lead_id", lead.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	file := fmt.Sprintf("%s/documents/%d", path, document.ID)
	browser.Get(file).AssertOK()
	client.ActingAs(&outsider).Get(file).AssertStatus(404)

	visitor := client.ActingAs(&guest)
	visitor.Get(path).AssertOK().AssertProp("lead.documents.0.name", "quote.png")
	visitor.Get(file).AssertOK()
	visitor.Delete(file).AssertStatus(403)
	visitor.Post(path+"/notes", url.Values{"body": {"Hello"}}).AssertStatus(403)

	browser.Delete(file).AssertRedirect(path)
	client.AssertDatabaseCount("lead_documents", 0)
	browser.Delete(path).AssertRedirect(fmt.Sprintf("/teams/%d/lead-stages/%d", team.ID, stages[0].ID))
	client.AssertDatabaseCount("leads", 0)
}

func TestTeamsGiveTheirLeadsFieldsOfTheirOwn(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	outsider := client.Create(factories.User)
	team := branchOf(t, client, owner, "Admissions")
	other := branchOf(t, client, outsider, "Other")
	stages, err := actions.LeadStages(client.Context(), team.ID)
	if err != nil {
		t.Fatal(err)
	}
	base := fmt.Sprintf("/teams/%d", team.ID)
	settings := base + "/lead-fields"
	browser := client.ActingAs(&owner).From(settings)
	field := func(name string) models.LeadField {
		t.Helper()
		found, err := model.Query[models.LeadField]().WhereEq("team_id", team.ID).WhereEq("name", name).First(client.Context())
		if err != nil {
			t.Fatal(err)
		}
		return found
	}

	client.ActingAs(&outsider).Get(settings).AssertStatus(404)
	browser.Get(settings).AssertOK().AssertInertia("LeadFields/Index").AssertPropMissing("fields.0")
	browser.PostJSON(settings, map[string]any{"name": "", "kind": "invented"}).AssertInvalid("name", "kind")
	browser.PostJSON(settings, map[string]any{"name": "Intake", "kind": "select"}).AssertInvalid("options")
	browser.PostJSON(settings, map[string]any{"name": "Passport number", "kind": "text", "required": true}).AssertRedirect(settings)
	browser.PostJSON(settings, map[string]any{"name": "passport NUMBER", "kind": "text"}).AssertInvalid("name")
	browser.PostJSON(settings, map[string]any{"name": "Preferred intake", "kind": "select", "options": []string{"Fall", " fall ", "Spring"}}).AssertRedirect(settings)
	browser.PostJSON(settings, map[string]any{"name": "Preferred universities", "kind": "multi_select", "creatable": true}).AssertRedirect(settings)
	browser.PostJSON(settings, map[string]any{"name": "Tuition budget", "kind": "number"}).AssertRedirect(settings)
	passport, intake, universities, budget := field("Passport number"), field("Preferred intake"), field("Preferred universities"), field("Tuition budget")
	browser.Get(settings).AssertProp("fields.1.options.1", "Spring").AssertPropMissing("fields.1.options.2").AssertProp("fields.2.creatable", true)

	lead := func(values map[string]string) map[string]any {
		return map[string]any{"name": "Maya Rai", "priority": "medium", "lead_step_id": stages[0].Steps[0].ID, "fields": values}
	}
	browser.PostJSON(base+"/leads", lead(nil)).AssertInvalid("fields." + passport.Key())
	browser.PostJSON(base+"/leads", lead(map[string]string{passport.Key(): "PA123", intake.Key(): "Winter"})).AssertInvalid("fields." + intake.Key())
	browser.PostJSON(base+"/leads", lead(map[string]string{passport.Key(): "PA123", budget.Key(): "plenty"})).AssertInvalid("fields." + budget.Key())
	browser.PostJSON(base+"/leads", lead(map[string]string{
		passport.Key(): " PA123 ", intake.Key(): "spring", universities.Key(): "Monash, Deakin", budget.Key(): "18000", "f999999": "stray", "f999998": "",
	})).AssertRedirect(fmt.Sprintf("%s/lead-stages/%d", base, stages[0].ID))
	saved, err := model.Query[models.Lead]().WhereEq("team_id", team.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("%s/leads/%d", base, saved.ID)
	values := "lead.fields."
	browser.Get(path).AssertOK().AssertProp(values+passport.Key(), "PA123").AssertProp(values+intake.Key(), "Spring").
		AssertProp(values+universities.Key(), "Monash, Deakin").AssertPropMissing(values+"f999999").AssertProp("fields.0.name", "Passport number")
	browser.Get(settings).AssertProp("fields.2.options.1", "Deakin")

	browser.PutJSON(fmt.Sprintf("%s/%d", settings, universities.ID), map[string]any{"name": "Universities", "kind": "text", "options": []string{"Monash"}}).AssertRedirect(settings)
	client.AssertDatabaseHas("lead_fields", db.Values{"id": universities.ID, "name": "Universities", "kind": "multi_select", "creatable": false})
	browser.PutJSON(base+"/lead-field-order", map[string]any{"ids": []int64{budget.ID, universities.ID, intake.ID, passport.ID}}).AssertRedirect(settings)
	browser.Get(settings).AssertProp("fields.0.name", "Tuition budget").AssertProp("fields.3.name", "Passport number")
	browser.PutJSON(base+"/lead-field-order", map[string]any{"ids": []int64{budget.ID}}).AssertStatus(404)

	client.ActingAs(&outsider).From(settings).Delete(fmt.Sprintf("/teams/%d/lead-fields/%d", other.ID, passport.ID)).AssertStatus(404)
	browser.Delete(fmt.Sprintf("%s/%d", settings, passport.ID)).AssertRedirect(settings)
	client.AssertDatabaseMissing("lead_fields", db.Values{"id": passport.ID})
	browser.Get(path).AssertPropMissing(values+passport.Key()).AssertProp(values+budget.Key(), "18000")
	browser.PutJSON(path, lead(map[string]string{budget.Key(): "20000"})).AssertRedirect(path)
	browser.Get(path).AssertProp(values+budget.Key(), "20000").AssertPropMissing(values + intake.Key())
}
