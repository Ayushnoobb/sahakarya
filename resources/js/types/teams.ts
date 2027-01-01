export type Organization = {
    payroll_jurisdiction?: string;
    calendar_mode?: string;
    id: number;
    name: string;
    owner_id: number;
    hr_enabled: boolean;
    restrict_attendance_ip: boolean;
};
export type Team = {
    id: number;
    name: string;
    owner_id: number;
    organization_id?: number | null;
    payroll_jurisdiction?: string;
    calendar_mode?: string;
};
export type TeamPageProps = {
    auth?: { id: number; name: string; email: string; digest_emails: boolean };
    organizationMode?: boolean;
    platformAdmin?: boolean;
    organizationCalendars?: Record<number, { mode: string; canEdit: boolean }>;
    editableTeamCalendars?: number[];
    currentTeamId?: number;
    hrDesk?: {
        organization_id: number;
        name: string;
        enabled: boolean;
        admin: boolean;
        finance: boolean;
        modules?: string[];
    } | null;
    // The modules each workspace's plan includes, by workspace id.
    teamModules?: Record<string, string[]>;
    teams?: Team[];
    guestTeamIds?: number[];
    navigationProjects?: { id: number; team_id: number; name: string }[];
    navigationLeadStages?: { id: number; team_id: number; name: string }[];
    chatRooms?: { id: number; team_id: number; name: string; kind: string; unread_count: number }[];
    chatMembers?: { id: number; team_id: number; name: string }[];
    invitation?: { email: string; teamName: string; registered: boolean };
    [key: string]: unknown;
};
