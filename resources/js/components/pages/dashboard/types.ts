import type { Team } from '@/types/teams';

export type Member = {
    id: number;
    membership_id: number;
    role: 'admin' | 'member' | 'guest';
    name: string;
    email: string;
    owner: boolean;
    employee?: { id: number; role: 'employee' | 'hr_admin' | 'admin' | 'finance'; job_title: string };
};
export type Staffing = { organization_id: number; manage: boolean; profiles: boolean };
export type Invitation = { id: number; email: string; expires_at: string; role: 'member' | 'admin' | 'guest' };
export type PeopleTab = 'members' | 'invitations';
export type DashboardProps = {
    team: Team;
    teamCode?: string;
    joinLink?: string;
    canInvite: boolean;
    canManageRoles?: boolean;
    staffing?: Staffing;
    members: Member[];
    invitations?: Invitation[];
};
