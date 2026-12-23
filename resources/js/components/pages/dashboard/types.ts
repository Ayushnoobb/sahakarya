import type { Team } from '@/types/teams';

export type Member = { id: number; name: string; email: string; owner: boolean };
export type Invitation = { id: number; email: string; expires_at: string };
export type PeopleTab = 'members' | 'invitations';
export type DashboardProps = {
    team: Team;
    teamCode?: string;
    canInvite: boolean;
    members: Member[];
    invitations?: Invitation[];
};
