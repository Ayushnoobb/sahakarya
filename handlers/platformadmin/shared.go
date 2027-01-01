package platformadmin

import (
	"context"
	"strconv"
	"strings"

	"app/models"
	"app/services"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type filters struct {
	Search string `json:"search"`
	Plan   int64  `json:"plan"`
	Status string `json:"status"`
	Kind   string `json:"kind"`
}

func listFilters(r *web.Request) filters {
	query := r.URL.Query()
	plan, _ := strconv.ParseInt(query.Get("plan"), 10, 64)
	return filters{Search: strings.TrimSpace(query.Get("search")), Plan: plan, Status: query.Get("status"), Kind: query.Get("kind")}
}

func suspension[T any](query *model.Builder[T], status string) *model.Builder[T] {
	switch status {
	case "suspended":
		return query.WhereNotNull("suspended_at")
	case "active":
		return query.WhereNull("suspended_at")
	}
	return query
}

// onPlan keeps the accounts on a plan. Accounts with no plan of their own are on the default one.
func onPlan[T any](query *model.Builder[T], planID int64, plans []models.Plan) *model.Builder[T] {
	for _, plan := range plans {
		if plan.ID == planID && plan.IsDefault {
			return query.WhereGroup(func(q *model.Builder[T]) *model.Builder[T] {
				return q.WhereEq("plan_id", planID).OrWhereGroup(func(q *model.Builder[T]) *model.Builder[T] { return q.WhereNull("plan_id") })
			})
		}
	}
	if planID > 0 {
		return query.WhereEq("plan_id", planID)
	}
	return query
}

func plansFor(ctx context.Context, audience string) ([]models.Plan, error) {
	return model.Query[models.Plan]().WhereEq("audience", audience).OrderBy("position").OrderBy("id").Get(ctx)
}

func person(user models.User) map[string]any {
	return map[string]any{"id": user.ID, "name": user.Name, "email": user.Email}
}

func usersByID(ctx context.Context, ids []int64) (map[int64]map[string]any, error) {
	users, err := model.Query[models.User]().WhereIn("id", ids).Get(ctx)
	people := make(map[int64]map[string]any, len(users))
	for _, user := range users {
		people[user.ID] = person(user)
	}
	return people, err
}

func tally(ids []int64) map[int64]int {
	counts := map[int64]int{}
	for _, id := range ids {
		counts[id]++
	}
	return counts
}

func isSuperAdmin(r *web.Request, userID int64) bool {
	return services.From(r).IsSuperAdmin(userID)
}

type confirmation struct {
	Confirm string `json:"confirm"`
}

func (f *confirmation) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Confirm, rule.Required, rule.Max(255)))
}

type membership struct {
	PlanID    int64      `json:"plan_id"`
	ExpiresOn *date.Date `json:"expires_on"`
	Note      string     `json:"note"`
}

func (f *membership) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.PlanID, rule.Min(0)), rule.Field(&f.Note, rule.Max(255)))
}

type suspensionInput struct {
	Reason string `json:"reason"`
}

func (f *suspensionInput) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Reason, rule.Max(255)))
}
