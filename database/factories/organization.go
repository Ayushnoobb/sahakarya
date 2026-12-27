package factories

import (
	"app/models"
	"go.laravel.com/factory"
)

var Organization = factory.New(func(fake *factory.Faker) models.Organization {
	return models.Organization{Name: fake.Name()}
})
