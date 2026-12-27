package mails

import "strings"

// Scope names where an email's subject lives; empty levels are left out.
type Scope struct{ Organization, Workspace, Project, Task string }

type ScopeRow struct{ Label, Value string }

func (s Scope) Rows() []ScopeRow {
	var rows []ScopeRow
	for _, row := range []ScopeRow{{"Organization", s.Organization}, {"Workspace", s.Workspace}, {"Project", s.Project}, {"Task", s.Task}} {
		if row.Value != "" {
			rows = append(rows, row)
		}
	}
	return rows
}

func (s Scope) subjectPrefix() string {
	var parts []string
	for _, part := range []string{s.Organization, s.Workspace, s.Project} {
		if part != "" {
			parts = append(parts, part)
		}
	}
	if len(parts) == 0 {
		return ""
	}
	return "[" + strings.Join(parts, " › ") + "] "
}
