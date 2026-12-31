package legal

import (
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

var documents = map[string]head.Head{
	"privacy": {Title: "Privacy policy", Description: "What Sahakarya collects when you use it, why, who can see it, and how to get it corrected or removed."},
	"terms":   {Title: "Terms of use", Description: "The agreement between you and Sahakarya when you create an account or use a workspace."},
	"cookies": {Title: "Cookie policy", Description: "Sahakarya sets only the cookies it needs to sign you in and keep forms safe. There are no advertising or analytics cookies."},
}

func Show(r *web.Request) *web.Response {
	document := r.PathValue("document")
	head.Merge(r, documents[document])
	return inertia.Render("Public/Legal", inertia.Props{"document": document})
}
