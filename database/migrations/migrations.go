package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_03_000000_create_teams_tables", Run: createTeamsTables},
	{Name: "2026_12_03_000001_create_projects_table", Run: createProjectsTable},
	{Name: "2026_12_03_000002_create_tasks_table", Run: createTasksTable},
	{Name: "2026_12_03_000003_create_categories_table", Run: createCategoriesTable},
	{Name: "2026_12_03_000004_add_task_category", Run: addTaskCategory},
	{Name: "2026_12_03_000005_add_category_color", Run: addCategoryColor},
	{Name: "2026_12_03_000006_add_task_details", Run: addTaskDetails},
	{Name: "2026_12_03_000007_add_project_order", Run: addProjectOrder},
	{Name: "2026_12_03_000008_create_chat_tables", Run: createChatTables},
	{Name: "2026_12_04_000000_add_chat_read_position", Run: addChatReadPosition},
	{Name: "2026_12_04_000001_create_task_notifications", Run: createTaskNotifications},
	{Name: "2026_12_26_000000_create_organizations", Run: createOrganizations},
	{Name: "2026_12_26_000001_create_hr_tables", Run: createHRTables},
	{Name: "2026_12_26_000002_create_hr_payroll", Run: createHRPayroll},
	{Name: "2026_12_26_000003_extend_payroll_records", Run: extendPayrollRecords},
	{Name: "2026_12_27_000000_add_digest_emails", Run: addDigestEmails},
	{Name: "2026_12_27_000001_extend_attendance", Run: extendAttendance},
	{Name: "2026_12_27_000002_create_registration_codes", Run: createRegistrationCodes},
	{Name: "2026_12_28_000000_add_collaboration", Run: addCollaboration},
	{Name: "2026_12_28_000001_add_workspace_mode", Run: addWorkspaceMode},
	{Name: "2026_12_29_000000_create_hr_salaries", Run: createHRSalaries},
	{Name: "2026_12_29_000001_enrol_branch_members", Run: enrolBranchMembers},
	{Name: "2026_12_29_000002_enrol_organization_owners", Run: enrolOrganizationOwners},
	{Name: "2026_12_29_000003_add_invitation_role", Run: addInvitationRole},
	{Name: "2026_12_29_000004_add_allowance_items", Run: addAllowanceItems},
}
