package leads

import (
	"app/models"
	"context"
	"net/mail"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"
)

const (
	choiceLimit = 80
	// MaxFieldOptions keeps a field's list of choices short enough to pick from.
	MaxFieldOptions = 200
)

// customValues keeps what was sent for the team's own fields, or says which field it cannot accept.
func customValues(fields []models.LeadField, sent map[string]*string) (map[string]string, *web.Response) {
	values := map[string]string{}
	for _, field := range fields {
		text := ""
		// A field left blank arrives as null.
		if given := sent[field.Key()]; given != nil {
			text = strings.TrimSpace(*given)
		}
		value, problem := fieldValue(field, text)
		if problem == "" && value == "" && field.Required {
			problem = "is required."
		}
		if problem != "" {
			return nil, web.Invalid("fields."+field.Key(), field.Name+" "+problem)
		}
		if value != "" {
			values[field.Key()] = value
		}
	}
	return values, nil
}

func fieldValue(field models.LeadField, value string) (string, string) {
	if value == "" {
		return "", ""
	}
	switch field.Kind {
	case models.LeadFieldLongText:
		if len(value) > 4000 {
			return "", "must be 4000 characters or fewer."
		}
	case models.LeadFieldNumber:
		if _, err := strconv.ParseFloat(value, 64); err != nil || len(value) > 30 {
			return "", "must be a number."
		}
	case models.LeadFieldDate:
		if _, err := time.Parse(time.DateOnly, value); err != nil {
			return "", "must be a date."
		}
	case models.LeadFieldEmail:
		if address, err := mail.ParseAddress(value); err != nil || address.Address != value || len(value) > 255 {
			return "", "must be an email address."
		}
	case models.LeadFieldLink:
		link, err := url.Parse(value)
		if err != nil || (link.Scheme != "http" && link.Scheme != "https") || link.Host == "" || len(value) > 2000 {
			return "", "must be a link that starts with http:// or https://."
		}
	case models.LeadFieldCheckbox:
		if value != "true" {
			return "", ""
		}
	case models.LeadFieldSelect:
		choice, ok := choiceOf(field, value)
		if !ok {
			return "", "must be one of its options."
		}
		return choice, ""
	case models.LeadFieldMultiSelect:
		chosen := Choices(strings.Split(value, ","))
		if len(chosen) > 30 {
			return "", "takes at most 30 choices."
		}
		for i, item := range chosen {
			choice, ok := choiceOf(field, item)
			if !ok {
				return "", "only takes its own options."
			}
			chosen[i] = choice
		}
		return strings.Join(chosen, ", "), ""
	default:
		if len(value) > 255 {
			return "", "must be 255 characters or fewer."
		}
	}
	return value, ""
}

func choiceOf(field models.LeadField, value string) (string, bool) {
	for _, option := range field.Options.V {
		if strings.EqualFold(option, value) {
			return option, true
		}
	}
	return value, field.Creatable && len(value) <= choiceLimit && !strings.Contains(value, ",")
}

// Choices tidies a list of options: trimmed, without blanks or repeats. Commas separate choices, so none keeps one.
func Choices(items []string) []string {
	choices := make([]string, 0, len(items))
	for _, item := range items {
		item = strings.Join(strings.Fields(strings.ReplaceAll(item, ",", " ")), " ")
		if item != "" && !slices.ContainsFunc(choices, func(other string) bool { return strings.EqualFold(other, item) }) {
			choices = append(choices, item)
		}
	}
	return choices
}

// rememberChoices adds what people typed into a creatable field to its options, so the next lead can pick it.
func rememberChoices(ctx context.Context, fields []models.LeadField, values map[string]string) error {
	for _, field := range fields {
		if !field.HasChoices() || !field.Creatable || values[field.Key()] == "" {
			continue
		}
		options := Choices(append(slices.Clone(field.Options.V), strings.Split(values[field.Key()], ",")...))
		if len(options) == len(field.Options.V) || len(options) > MaxFieldOptions {
			continue
		}
		if err := model.Update(ctx, &field, db.Values{"options": db.NewJSON(options)}); err != nil {
			return err
		}
	}
	return nil
}
