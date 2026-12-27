import type { Team } from '@/types/teams';

export type Member = {
    id: number;
    membership_id: number;
    role: 'admin' | 'member' | 'guest';
    name: string;
    email: string;
    owner: boolean;
};
export type Invitation = { id: number; email: string; expires_at: string };
export type PeopleTab = 'members' | 'invitations';
export type DashboardProps = {
    team: Team;
    teamCode?: string;
    joinLink?: string;
    canInvite: boolean;
    canManageRoles?: boolean;
    members: Member[];
    invitations?: Invitation[];
};
