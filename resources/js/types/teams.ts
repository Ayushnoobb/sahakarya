export type Organization = {
    id: number;
    name: string;
    owner_id: number;
    hr_enabled: boolean;
    restrict_attendance_ip: boolean;
};
export type Team = { id: number; name: string; owner_id: number; organization_id?: number | null };
export type TeamPageProps = {
    auth?: { id: number; name: string; email: string; digest_emails: boolean };
    organizationMode?: boolean;
    currentTeamId?: number;
    hrDesk?: { organization_id: number; name: string; enabled: boolean; admin: boolean } | null;
    teams?: Team[];
    guestTeamIds?: number[];
    navigationProjects?: { id: number; team_id: number; name: string }[];
    chatRooms?: { id: number; team_id: number; name: string; kind: string; unread_count: number }[];
    chatMembers?: { id: number; team_id: number; name: string }[];
    invitation?: { email: string; teamName: string; registered: boolean };
    [key: string]: unknown;
};
