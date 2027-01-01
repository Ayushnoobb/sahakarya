package platformadmin

import (
	"context"
	"log/slog"
	"strings"

	"app/actions"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"
)

const private = "private, no-store"

func Organizations(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	filters := listFilters(r)
	plans, err := plansFor(r, models.PlanForOrganizations)
	if err != nil {
		return web.Fail(err)
	}
	query := model.Query[models.Organization]()
	if filters.Search != "" {
		query = query.WhereLike("name", "%"+filters.Search+"%", false)
	}
	query = onPlan(suspension(query, filters.Status), filters.Plan, plans)
	organizations, err := query.OrderBy("name").OrderBy("id").Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}
	ids, owners := []int64{}, []int64{}
	for _, organization := range organizations.Items() {
		ids, owners = append(ids, organization.ID), append(owners, organization.OwnerID)
	}
	people, err := usersByID(r, owners)
	if err != nil {
		return web.Fail(err)
	}
	branches, err := model.Query[models.Team]().WhereIn("organization_id", ids).Pluck[int64](r, "organization_id")
	if err != nil {
		return web.Fail(err)
	}
	seats := map[int64]int{}
	for _, id := range ids {
		taken, err := actions.OrganizationPeople(r, id)
		if err != nil {
			return web.Fail(err)
		}
		seats[id] = len(taken)
	}
	return inertia.Render("PlatformAdmin/Organizations", inertia.Props{
		"organizations": organizations.WithQueryString(), "owners": people, "branches": tally(branches),
		"people": seats, "plans": plans, "filters": filters,
	}).WithHeader("Cache-Control", private)
}

func Organization(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	branches, err := model.Query[models.Team]().WhereEq("organization_id", org.ID).OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	owner, err := model.Find[models.User](r, org.OwnerID)
	if err != nil {
		return web.Fail(err)
	}
	plans, err := plansFor(r, models.PlanForOrganizations)
	if err != nil {
		return web.Fail(err)
	}
	plan, err := actions.OrganizationPlan(r, org)
	if err != nil {
		return web.Fail(err)
	}
	usage, err := organizationUsage(r, org.ID)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/Organization", inertia.Props{
		"organization": org, "branches": branches, "owner": person(owner), "plans": plans, "plan": plan, "usage": usage,
		"planNote": org.PlanNote, "suspendedReason": org.SuspendedReason,
	}).WithHeader("Cache-Control", private)
}

// DestroyOrganization removes the organization with its branches and everything in them.
func DestroyOrganization(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	org, err := model.FromRoute[models.Organization](r, "organization")
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[confirmation]()
	if err != nil {
		return web.Fail(err)
	}
	if strings.TrimSpace(input.Confirm) != org.Name {
		return web.Invalid("confirm", "Type the organization’s name exactly to delete it.")
	}
	var files []string
	err = db.Transaction(r, func(ctx context.Context) error {
		teams := db.Table("teams").WhereEq("organization_id", org.ID).Select("id")
		if files, err = teamFiles(ctx, teams); err != nil {
			return err
		}
		documents, err := db.Table("hr_documents").WhereEq("organization_id", org.ID).Pluck[string](ctx, "path")
		if err != nil {
			return err
		}
		files = append(files, documents...)
		if err := model.Delete(ctx, &org); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), "organization.deleted", org.Name, "")
	})
	if err != nil {
		return web.Fail(err)
	}
	removeFiles(r, files)
	inertia.Flash(r, "status", org.Name+" was deleted.")
	return web.RedirectRoute("platform-admin.organizations")
}

type usage struct {
	People       int `json:"people"`
	Branches     int `json:"branches"`
	Projects     int `json:"projects"`
	Tasks        int `json:"tasks"`
	Leads        int `json:"leads"`
	Transactions int `json:"transactions"`
	Messages     int `json:"messages"`
}

func organizationUsage(ctx context.Context, organizationID int64) (usage, error) {
	people, err := actions.OrganizationPeople(ctx, organizationID)
	if err != nil {
		return usage{}, err
	}
	counts, err := teamUsage(ctx, func() *db.Query { return db.Table("teams").WhereEq("organization_id", organizationID).Select("id") })
	counts.People = len(people)
	return counts, err
}

// teamUsage counts what lives in a set of workspaces. It takes a function because a query can be used once.
func teamUsage(ctx context.Context, teams func() *db.Query) (usage, error) {
	var counts usage
	projects := func() *db.Query { return db.Table("projects").WhereIn("team_id", teams()).Select("id") }
	for _, count := range []struct {
		into  *int
		query *db.Query
	}{
		{&counts.Branches, teams()},
		{&counts.Projects, projects()},
		{&counts.Tasks, db.Table("tasks").WhereIn("project_id", projects())},
		{&counts.Leads, db.Table("leads").WhereIn("team_id", teams())},
		{&counts.Transactions, db.Table("transactions").WhereIn("team_id", teams())},
		{&counts.Messages, db.Table("chat_messages").WhereIn("chat_room_id", db.Table("chat_rooms").WhereIn("team_id", teams()).Select("id"))},
	} {
		total, err := count.query.Count(ctx)
		if err != nil {
			return counts, err
		}
		*count.into = int(total)
	}
	return counts, nil
}

// teamFiles lists what the workspaces keep on disk, read before their rows are deleted.
func teamFiles(ctx context.Context, teams *db.Query) ([]string, error) {
	ids, err := teams.Pluck[int64](ctx, "id")
	if err != nil || len(ids) == 0 {
		return nil, err
	}
	tasks := func() *db.Query {
		return db.Table("tasks").WhereIn("project_id", db.Table("projects").WhereIn("team_id", ids).Select("id")).Select("id")
	}
	var files []string
	for _, query := range []struct {
		from   *db.Query
		column string
	}{
		{db.Table("task_images").WhereIn("task_id", tasks()), "path"},
		{db.Table("task_files").WhereIn("task_id", tasks()), "path"},
		{db.Table("lead_documents").WhereIn("lead_id", db.Table("leads").WhereIn("team_id", ids).Select("id")), "path"},
		{db.Table("chat_messages").WhereNotNull("file_path").WhereIn("chat_room_id", db.Table("chat_rooms").WhereIn("team_id", ids).Select("id")), "file_path"},
	} {
		paths, err := query.from.Pluck[string](ctx, query.column)
		if err != nil {
			return nil, err
		}
		files = append(files, paths...)
	}
	return files, nil
}

func removeFiles(r *web.Request, files []string) {
	for _, path := range files {
		if err := storage.Use("local").Delete(context.WithoutCancel(r), path); err != nil {
			slog.WarnContext(r, "Could not remove a deleted account's file", "path", path, "error", err)
		}
	}
}
