import { useState } from 'react';
import { MagnifyingGlass, Users } from '@phosphor-icons/react';
import { button, caption, empty, listToolbar, search } from '@/lib/ui';
import { cn } from '@/lib/utils';
import PeopleTabs from './PeopleTabs';
import MembersTable from './MembersTable';
import InvitationsTable from './InvitationsTable';
import type { Member, Invitation, PeopleTab, Staffing } from './types';

type Props = {
    teamId: number;
    members: Member[];
    invitations: Invitation[];
    canInvite: boolean;
    canManageRoles?: boolean;
    staffing?: Staffing;
    onInvite: () => void;
};
export default function PeopleDirectory({
    teamId,
    members,
    invitations,
    canInvite,
    canManageRoles,
    staffing,
    onInvite,
}: Props) {
    const [query, setQuery] = useState('');
    const [tab, setTab] = useState<PeopleTab>('members');
    const visibleMembers = members.filter((member) =>
        `${member.name} ${member.email}`.toLowerCase().includes(query.toLowerCase()),
    );
    const visibleInvitations = invitations.filter((invitation) =>
        invitation.email.toLowerCase().includes(query.toLowerCase()),
    );
    return (
        <>
            <PeopleTabs
                tab={tab}
                onChange={setTab}
                canInvite={canInvite}
                memberCount={members.length}
                invitationCount={invitations.length}
            />
            <section id="people-list" role="tabpanel" aria-labelledby={`${tab}-tab`}>
                <div className={listToolbar}>
                    <label className={search}>
                        <MagnifyingGlass size={18} />
                        <input
                            aria-label={tab === 'members' ? 'Search members' : 'Search invitations'}
                            placeholder={tab === 'members' ? 'Search by name or email…' : 'Search invitations…'}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <span className={cn(caption, 'max-[760px]:text-[11px]')}>
                        {tab === 'members'
                            ? `${visibleMembers.length} ${visibleMembers.length === 1 ? 'person' : 'people'}`
                            : `${visibleInvitations.length} ${visibleInvitations.length === 1 ? 'invitation' : 'invitations'}`}
                    </span>
                </div>
                {tab === 'members' ? (
                    <MembersTable
                        members={visibleMembers}
                        teamId={teamId}
                        canManageRoles={canManageRoles}
                        staffing={staffing}
                    />
                ) : (
                    <InvitationsTable
                        teamId={teamId}
                        invitations={visibleInvitations}
                        canManageRoles={canManageRoles}
                    />
                )}
                {(tab === 'members' ? visibleMembers.length === 0 : visibleInvitations.length === 0) && (
                    <div className={empty}>
                        <Users size={28} />
                        <h2>{query ? 'No matches found' : 'No invitations waiting'}</h2>
                        <p>
                            {query
                                ? 'Try another name or email address.'
                                : 'Invite someone by email and their invitation will appear here.'}
                        </p>
                        {!query && canInvite && (
                            <button className={button} onClick={onInvite}>
                                Invite a teammate
                            </button>
                        )}
                    </div>
                )}
            </section>
        </>
    );
}
