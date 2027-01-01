package bootstrap

import (
	"app/actions"
	"context"
	"os"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/internal/identity"
	"app/jobs"
	"app/listeners"
	"app/mails"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
	"time"
)

func Options() laravel.Options {
	return laravel.Options{
		Register: func(app *laravel.Registrar) error {
			env := app.Env()
			app.Mailer("mailtrap", mails.Mailtrap{Key: env.String("MAILTRAP_API_KEY", "")})
			app.Mailer("smtp", mails.SMTP{
				Host:       env.String("SMTP_HOST", ""),
				Port:       env.Int("SMTP_PORT", 587),
				Username:   env.String("SMTP_USER", ""),
				Password:   env.String("SMTP_PASSWORD", ""),
				Encryption: env.String("SMTP_ENCRYPTION", "starttls"),
				Timeout:    time.Duration(env.Int("SMTP_TIMEOUT", 30)) * time.Second,
			})
			return nil
		},
		Head: pageHead(),
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			if os.Getenv("TRUST_LOOPBACK_PROXY") == "true" {
				m.Proxies = []string{"127.0.0.1", "::1"}
			}
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:          share,
				EncryptHistory: true,
				ErrorPage:      "Error",
			})
		},
		Views: resources.Views,

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	props := inertia.Props{"name": config.From(r).App.Name, "status": r.Session().Get("status")}
	if user := models.CurrentUser(r); user != nil {
		props["platformAdmin"] = services.From(r).IsSuperAdmin(user.ID)
		props["organizationMode"] = user.WorkspaceMode == identity.OrganizationWorkspace
		props["auth"] = map[string]any{"id": user.ID, "name": user.Name, "email": user.Email, "digest_emails": user.DigestEmails}
		memberships, err := model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).With("team").OrderBy("id").Get(r)
		if err != nil {
			return nil, err
		}
		if err := shareCalendars(r, props, user.ID, memberships); err != nil {
			return nil, err
		}
		teams := make([]models.Team, 0, len(memberships))
		guestOf := []int64{}
		for _, membership := range memberships {
			teams = append(teams, *membership.Team)
			if membership.Role == models.TeamGuest {
				guestOf = append(guestOf, membership.TeamID)
			}
		}
		props["teams"] = teams
		modules, err := actions.TeamModules(r, teams)
		if err != nil {
			return nil, err
		}
		props["teamModules"] = modules
		if teamID, ok := r.Session().Value[int64]("current_team_id"); ok {
			props["currentTeamId"] = teamID
		}
		desk, err := hrDesk(r, user.ID)
		if err != nil {
			return nil, err
		}
		if desk != nil {
			props["hrDesk"] = desk
		}
		props["guestTeamIds"] = guestOf
		teamIDs := make([]int64, 0, len(teams))
		for _, team := range teams {
			teamIDs = append(teamIDs, team.ID)
		}
		projects, err := model.Query[models.Project]().Select("id", "team_id", "name").WhereIn("team_id", teamIDs).OrderBy("name").OrderBy("id").Get[models.Project](r)
		if err != nil {
			return nil, err
		}
		props["navigationProjects"] = projects
		stages, err := model.Query[models.LeadStage]().Select("id", "team_id", "name").WhereIn("team_id", teamIDs).OrderBy("position").OrderBy("id").Get[models.LeadStage](r)
		if err != nil {
			return nil, err
		}
		props["navigationLeadStages"] = stages
		if err := shareChat(r, props, teamIDs, user.ID); err != nil {
			return nil, err
		}
	}
	return props, nil
}

// hrDesk describes the signed-in user's organization for the sidebar, or nil when they have none.
func hrDesk(ctx context.Context, userID int64) (map[string]any, error) {
	admin, finance := true, true
	organization, err := model.Query[models.Organization]().WhereEq("owner_id", userID).OrderBy("id").First(ctx)
	if db.IsNotFound(err) {
		var membership models.OrganizationMember
		membership, err = model.Query[models.OrganizationMember]().WhereEq("user_id", userID).WhereEq("active", true).OrderBy("id").First(ctx)
		if db.IsNotFound(err) {
			return nil, nil
		}
		if err != nil {
			return nil, err
		}
		admin, finance = membership.ManagesHR(), membership.ManagesPay()
		organization, err = model.Find[models.Organization](ctx, membership.OrganizationID)
	}
	if err != nil {
		return nil, err
	}
	plan, err := actions.OrganizationPlan(ctx, organization)
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"organization_id": organization.ID, "name": organization.Name, "enabled": organization.HREnabled, "admin": admin, "finance": finance,
		"modules": plan.ModuleList(),
	}, nil
}
