package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/chatchannels"
	"app/handlers/chatmessages"
	"app/handlers/chatreads"
	"app/handlers/chats"
	"app/handlers/currentteams"
	"app/handlers/dashboard"
	"app/handlers/directchats"
	"app/handlers/invitationacceptances"
	"app/handlers/notificationreads"
	"app/handlers/notifications"
	"app/handlers/profiles"
	"app/handlers/projectcategories"
	"app/handlers/projectorder"
	"app/handlers/projects"
	"app/handlers/projecttasks"
	"app/handlers/registrations"
	"app/handlers/sessions"
	"app/handlers/taskcategories"
	"app/handlers/taskimages"
	"app/handlers/teaminvitations"
	"app/handlers/teammemberships"
	"app/handlers/teams"
	"app/handlers/welcome"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("login").Middleware(auth.RedirectIfAuthenticated{})
	route.Post("/login", sessions.Store).Middleware(auth.RedirectIfAuthenticated{}, middleware.ThrottlePerMinute(5))
	route.Get("/dashboard", dashboard.Show).Name("dashboard").Middleware(auth.Authenticate{})

	route.Post("/register", registrations.Store).Middleware(auth.RedirectIfAuthenticated{}, middleware.ThrottlePerMinute(5))
	route.Get("/invitations/{token}", teaminvitations.Show).Name("invitations.show").Middleware(middleware.ThrottlePerMinute(30))
	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy)
		route.Get("/notifications", notifications.Index)
		route.Put("/notifications/{notification}", notifications.Update)
		route.Post("/notification-reads", notificationreads.Store)
		route.Get("/teams/{team}/chats", chats.Index)
		route.Post("/teams/{team}/chats/{room}/read", chatreads.Store)
		route.Get("/teams/{team}/chats/{room}", chats.Show).Name("chats.show")
		route.Get("/teams/{team}/chats/{room}/messages", chatmessages.Index)
		route.Post("/teams/{team}/chats/{room}/messages", chatmessages.Store).Middleware(middleware.ThrottlePerMinute(120))
		route.Post("/teams/{team}/channels", chatchannels.Store).Middleware(middleware.ThrottlePerMinute(20))
		route.Post("/teams/{team}/direct-messages", directchats.Store).Middleware(middleware.ThrottlePerMinute(30))
		route.Get("/profile", profiles.Show).Name("profile.show")
		route.Get("/teams/{team}/projects", projects.Index).Name("projects.index")
		route.Post("/teams/{team}/projects", projects.Store).Middleware(middleware.ThrottlePerMinute(20))
		route.Put("/teams/{team}/projects/{project}/order", projectorder.Update)
		route.Get("/teams/{team}/projects/{project}", projecttasks.Index).Name("projects.show")
		route.Post("/teams/{team}/projects/{project}/tasks", projecttasks.Store)
		route.Post("/teams/{team}/projects/{project}/categories", projectcategories.Store)
		route.Put("/teams/{team}/projects/{project}/categories/{category}", projectcategories.Update)
		route.Delete("/teams/{team}/projects/{project}/categories/{category}", projectcategories.Destroy)
		route.Put("/teams/{team}/projects/{project}/tasks/{task}/category", taskcategories.Update)
		route.Get("/teams/{team}/projects/{project}/tasks/{task}/images/{image}", taskimages.Show)
		route.Put("/teams/{team}/projects/{project}/tasks/{task}", projecttasks.Update)
		route.Delete("/teams/{team}/projects/{project}/tasks/{task}", projecttasks.Destroy)
		route.Get("/teams/new", teams.Create)
		route.Post("/teams", teams.Store).Middleware(middleware.ThrottlePerMinute(10))
		route.Post("/team-memberships", teammemberships.Store).Middleware(middleware.ThrottlePerMinute(5))
		route.Put("/current-team", currentteams.Update)
		route.Post("/teams/{team}/invitations", teaminvitations.Store).Middleware(middleware.ThrottlePerMinute(10))
		route.Post("/invitations/{token}/accept", invitationacceptances.Store).Middleware(middleware.ThrottlePerMinute(10))
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
