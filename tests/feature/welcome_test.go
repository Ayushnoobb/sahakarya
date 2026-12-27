package feature_test

import (
	"testing"

	laravel "go.laravel.com"

	"app/tests"
)

func TestTheWelcomePageRenders(t *testing.T) {
	client := tests.New(t)

	client.Get("/login").AssertOK().AssertInertia("Welcome").AssertProp("laravelVersion", laravel.Version)
}
