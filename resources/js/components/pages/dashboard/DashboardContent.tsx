import { useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import { button, buttonPrimary, eyebrow, pageHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';
import InvitePeopleForm from './InvitePeopleForm';
import PeopleDirectory from './PeopleDirectory';
import TeamCode from './TeamCode';
import type { DashboardProps } from './types';

export type { DashboardProps } from './types';

export default function DashboardContent({
    team,
    teamCode,
    joinLink,
    canInvite,
    canManageRoles,
    staffing,
    members,
    invitations = [],
}: DashboardProps) {
    const [inviteOpen, setInviteOpen] = useState(false);
    return (
        <>
            <div className={pageHeading}>
                <div>
                    <p className={cn(eyebrow, 'mt-0! text-[11.5px]! text-brand-ink!')}>{team.name}</p>
                    <h1 className="m-0 font-sans text-[30px] leading-[1.15] font-[650] tracking-[-0.035em] [overflow-wrap:anywhere]">
                        People
                    </h1>
                    <p>Manage who’s part of {team.name}.</p>
                </div>
                {canInvite && (
                    <button
                        className={cn(button, buttonPrimary, 'max-[760px]:text-[11px]')}
                        onClick={() => setInviteOpen(!inviteOpen)}
                        aria-expanded={inviteOpen}
                        aria-controls="invite-panel"
                    >
                        <Plus size={17} />
                        Invite people
                    </button>
                )}
            </div>
            {canInvite && inviteOpen && (
                <InvitePeopleForm team={team} canManageRoles={canManageRoles} onClose={() => setInviteOpen(false)} />
            )}
            <PeopleDirectory
                teamId={team.id}
                members={members}
                invitations={invitations}
                canInvite={canInvite}
                canManageRoles={canManageRoles}
                staffing={staffing}
                onInvite={() => setInviteOpen(true)}
            />
            {canInvite && <TeamCode teamName={team.name} teamCode={teamCode} joinLink={joinLink} />}
        </>
    );
}
