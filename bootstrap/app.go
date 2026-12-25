package bootstrap

import (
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
		props["auth"] = map[string]any{"id": user.ID, "name": user.Name, "email": user.Email}
		memberships, err := model.Query[models.TeamMembership]().WhereEq("user_id", user.ID).With("team").OrderBy("id").Get(r)
		if err != nil {
			return nil, err
		}
		teams := make([]models.Team, 0, len(memberships))
		for _, membership := range memberships {
			teams = append(teams, *membership.Team)
		}
		props["teams"] = teams
		teamIDs := make([]int64, 0, len(teams))
		for _, team := range teams {
			teamIDs = append(teamIDs, team.ID)
		}
		projects, err := model.Query[models.Project]().Select("id", "team_id", "name").WhereIn("team_id", teamIDs).OrderBy("name").OrderBy("id").Get[models.Project](r)
		if err != nil {
			return nil, err
		}
		props["navigationProjects"] = projects
		if err := shareChat(r, props, teamIDs, user.ID); err != nil {
			return nil, err
		}
	}
	return props, nil
}
