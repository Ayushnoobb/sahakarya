import { useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import InvitePeopleForm from './InvitePeopleForm';
import PeopleDirectory from './PeopleDirectory';
import TeamCode from './TeamCode';
import type { DashboardProps } from './types';

export type { DashboardProps } from './types';

export default function DashboardContent({ team, teamCode, canInvite, members, invitations = [] }: DashboardProps) {
    const [inviteOpen, setInviteOpen] = useState(false);
    return (
        <>
            <div className="ts-page-heading">
                <div>
                    <h1>People</h1>
                    <p>Manage who’s part of {team.name}.</p>
                </div>
                {canInvite && (
                    <button
                        className="ts-button ts-primary"
                        onClick={() => setInviteOpen(!inviteOpen)}
                        aria-expanded={inviteOpen}
                        aria-controls="invite-panel"
                    >
                        <Plus size={17} />
                        Invite people
                    </button>
                )}
            </div>
            {canInvite && inviteOpen && <InvitePeopleForm team={team} onClose={() => setInviteOpen(false)} />}
            <PeopleDirectory
                teamId={team.id}
                members={members}
                invitations={invitations}
                canInvite={canInvite}
                onInvite={() => setInviteOpen(true)}
            />
            {canInvite && <TeamCode teamName={team.name} teamCode={teamCode} />}
        </>
    );
}
