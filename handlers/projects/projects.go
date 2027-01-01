package projects

import (
	"app/actions"
	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type NewProject struct {
	Name        string  `json:"name"`
	Description *string `json:"description"`
}

func (f *NewProject) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
		rule.Field(&f.Description, rule.Max(2000)),
	)
}

func Index(r *web.Request) *web.Response {
	team, err := MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	projects, err := model.Query[models.Project]().WhereEq("team_id", team.ID).OrderByDesc("created_at").OrderByDesc("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}
	progress, err := actions.TeamProjectProgress(r, team.ID)
	if err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	return inertia.Render("Projects/Index", inertia.Props{
		"team": team, "projects": projects.Items(), "total": projects.Total(), "progress": progress,
		"currentPage": projects.CurrentPage(), "nextPageUrl": projects.NextPageURL(), "previousPageUrl": projects.PreviousPageURL(),
	})
}

func Store(r *web.Request) *web.Response {
	team, err := MemberTeam(r)
	if err != nil {
		return web.Fail(err)
	}
	input, err := r.Validate[NewProject]()
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.CheckProjectLimit(r, *team); err != nil {
		return web.Fail(err)
	}
	project := models.Project{TeamID: team.ID, CreatedBy: models.CurrentUser(r).ID, Name: input.Name, Description: input.Description}
	if err := model.Create(r, &project); err != nil {
		return web.Fail(err)
	}
	r.Session().Put("current_team_id", team.ID)
	inertia.Flash(r, "status", "Project created.")
	return web.RedirectRoute("projects.index", "team", team.ID)
}

func MemberTeam(r *web.Request) (*models.Team, error) {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return nil, err
	}
	_, err = model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", models.CurrentUser(r).ID).First(r)
	if err != nil {
		return nil, err
	}
	return &team, nil
}

func MemberProject(r *web.Request) (*models.Team, *models.Project, error) {
	team, err := model.FromRoute[models.Team](r, "team")
	if err != nil {
		return nil, nil, err
	}
	_, err = model.Query[models.TeamMembership]().WhereEq("team_id", team.ID).WhereEq("user_id", models.CurrentUser(r).ID).First(r)
	if err != nil {
		return nil, nil, err
	}
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return nil, nil, err
	}
	if project.TeamID != team.ID {
		return nil, nil, &db.NotFoundError{Table: "projects"}
	}
	return &team, &project, nil
}
