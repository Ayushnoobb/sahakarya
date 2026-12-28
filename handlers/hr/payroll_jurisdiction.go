package hr

import (
	"context"

	"app/models"
	"go.laravel.com/model"
)

func payrollJurisdiction(ctx context.Context, org models.Organization, userID int64) (string, error) {
	ids, err := model.Query[models.TeamMembership]().WhereEq("user_id", userID).
		Where("role", "!=", models.TeamGuest).Pluck[int64](ctx, "team_id")
	if err != nil {
		return "", err
	}
	overrides, err := model.Query[models.Team]().WhereEq("organization_id", org.ID).WhereIn("id", ids).
		Where("payroll_jurisdiction", "!=", "").Pluck[string](ctx, "payroll_jurisdiction")
	if err != nil {
		return "", err
	}
	if len(overrides) == 0 {
		return org.PayrollJurisdiction, nil
	}
	for _, jurisdiction := range overrides {
		if jurisdiction != overrides[0] {
			return org.PayrollJurisdiction, nil
		}
	}
	return overrides[0], nil
}
