package routes

import (
	"app/handlers/registrationcodes"
	"app/handlers/registrations"
	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)
	route.Post("/auth/register", registrations.Store).Middleware(middleware.ThrottlePerMinute(5))
	route.Post("/auth/register/code", registrationcodes.Store).Middleware(middleware.ThrottlePerMinute(5).WithBucket("registration-code"))
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
