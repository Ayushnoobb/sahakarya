package bootstrap

import (
	"go.laravel.com/head"
)

// pageHead keeps the workspace itself out of search results: only the public
// routes in routes/web.go opt back in.
func pageHead() head.Config {
	return head.Config{
		Defaults: head.Head{
			TitleTemplate: "%s · Sahakarya",
			Description:   "Sahakarya is one workspace for project boards, team chat and an HR desk for attendance, leave and payroll.",
			Canonical:     head.CurrentURL(),
			Robots:        "noindex, nofollow",
			Type:          "website",
			SiteName:      "Sahakarya",
			TwitterCard:   "summary_large_image",
			Images: []head.Image{{
				URL: "/site/board.jpg", Width: 2336, Height: 1520,
				Alt: "A Sahakarya project board with task cards in Backlog, In progress and Review columns",
			}},
			ThemeColors: []head.ThemeColor{
				{Color: "#f1efec"},
				{Color: "#0a0c18", Media: head.Dark},
			},
		},
		Errors: func(int) head.Head {
			return head.Head{Robots: "noindex, follow"}
		},
	}
}
