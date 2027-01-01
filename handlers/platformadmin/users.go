package platformadmin

import (
	"context"
	"strings"

	"app/actions"
	"app/internal/identity"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

// Individuals is the old address of the list of individual accounts.
func Individuals(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	return web.Redirect("/platform-admin/users?kind=" + identity.IndividualWorkspace)
}

func account(r *web.Request, user models.User) map[string]any {
	return map[string]any{
		"id": user.ID, "name": user.Name, "email": user.Email, "email_verified_at": user.EmailVerifiedAt,
		"kind": user.WorkspaceMode, "plan_id": user.PlanID, "plan_expires_at": user.PlanExpiresAt,
		"suspended_at": user.SuspendedAt, "created_at": user.CreatedAt, "platform_admin": isSuperAdmin(r, user.ID),
	}
}

func Users(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	filters := listFilters(r)
	plans, err := plansFor(r, models.PlanForIndividuals)
	if err != nil {
		return web.Fail(err)
	}
	query := model.Query[models.User]()
	if filters.Search != "" {
		pattern := "%" + filters.Search + "%"
		query = query.WhereGroup(func(q *model.Builder[models.User]) *model.Builder[models.User] {
			return q.WhereLike("name", pattern, false).OrWhereLike("email", pattern, false)
		})
	}
	if filters.Kind == identity.IndividualWorkspace || filters.Kind == identity.OrganizationWorkspace {
		query = query.WhereEq("workspace_mode", filters.Kind)
	}
	query = onPlan(suspension(query, filters.Status), filters.Plan, plans)
	users, err := query.OrderBy("name").OrderBy("id").Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}
	ids := []int64{}
	for _, user := range users.Items() {
		ids = append(ids, user.ID)
	}
	owned, err := model.Query[models.Team]().WhereIn("owner_id", ids).WhereNull("organization_id").Pluck[int64](r, "owner_id")
	if err != nil {
		return web.Fail(err)
	}
	rows := users.WithQueryString().Map(func(user models.User) map[string]any { return account(r, user) })
	return inertia.Render("PlatformAdmin/Users", inertia.Props{
		"users": rows, "workspaces": tally(owned), "plans": plans, "filters": filters,
	}).WithHeader("Cache-Control", private)
}

func User(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	inertia.EncryptHistory(r)
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	memberships, err := model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).With("team").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	organizations, err := model.Query[models.Organization]().WhereEq("owner_id", user.ID).OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	plans, err := plansFor(r, models.PlanForIndividuals)
	if err != nil {
		return web.Fail(err)
	}
	plan, err := actions.UserPlan(r, user)
	if err != nil {
		return web.Fail(err)
	}
	counts, err := teamUsage(r, func() *db.Query { return ownWorkspaces(user.ID) })
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("PlatformAdmin/User", inertia.Props{
		"user": account(r, user), "memberships": memberships, "organizations": organizations, "plans": plans, "plan": plan,
		"usage": counts, "planNote": user.PlanNote, "suspendedReason": user.SuspendedReason, "self": user.ID == models.CurrentUser(r).ID,
	}).WithHeader("Cache-Control", private)
}

func ownWorkspaces(userID int64) *db.Query {
	return db.Table("teams").WhereEq("owner_id", userID).WhereNull("organization_id").Select("id")
}

// DestroyUser removes the person and the workspaces they own. What they made in other people's
// workspaces is handed to those workspaces' owners first, so it is not deleted along with them.
func DestroyUser(r *web.Request) *web.Response {
	if !allowed(r) {
		return web.Abort(403)
	}
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[confirmation]()
	if err != nil {
		return web.Fail(err)
	}
	switch {
	case user.ID == models.CurrentUser(r).ID:
		return web.Invalid("confirm", "You cannot delete your own account from here.")
	case isSuperAdmin(r, user.ID):
		return web.Invalid("confirm", "A platform administrator cannot be deleted.")
	case !strings.EqualFold(strings.TrimSpace(input.Confirm), user.Email):
		return web.Invalid("confirm", "Type the person’s email address exactly to delete them.")
	}
	owns, err := model.Query[models.Organization]().WhereEq("owner_id", user.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if owns {
		return web.Invalid("confirm", "This person owns an organization. Delete the organization first.")
	}
	var files []string
	err = db.Transaction(r, func(ctx context.Context) error {
		for _, statement := range []string{
			`update projects p set created_by = t.owner_id from teams t where t.id = p.team_id and p.created_by = ? and t.owner_id <> ?`,
			`update tasks k set created_by = t.owner_id from projects p join teams t on t.id = p.team_id
				where p.id = k.project_id and k.created_by = ? and t.owner_id <> ?`,
			`update chat_rooms c set created_by = t.owner_id from teams t where t.id = c.team_id and c.created_by = ? and t.owner_id <> ?`,
		} {
			if _, err := db.Exec(ctx, statement, user.ID, user.ID); err != nil {
				return err
			}
		}
		if files, err = teamFiles(ctx, ownWorkspaces(user.ID)); err != nil {
			return err
		}
		sent, err := db.Table("chat_messages").WhereEq("user_id", user.ID).WhereNotNull("file_path").Pluck[string](ctx, "file_path")
		if err != nil {
			return err
		}
		files = append(files, sent...)
		if err := model.Delete(ctx, &user); err != nil {
			return err
		}
		return actions.RecordPlatformEvent(ctx, models.CurrentUser(r), "user.deleted", user.Email, user.Name)
	})
	if err != nil {
		return web.Fail(err)
	}
	removeFiles(r, files)
	inertia.Flash(r, "status", user.Name+" was deleted.")
	return web.RedirectRoute("platform-admin.users")
}
