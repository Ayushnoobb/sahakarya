import { useState } from 'react';
import { MagnifyingGlass, Users } from '@phosphor-icons/react';
import PeopleTabs from './PeopleTabs';
import MembersTable from './MembersTable';
import InvitationsTable from './InvitationsTable';
import type { Member, Invitation, PeopleTab } from './types';

type Props = {
    teamId: number;
    members: Member[];
    invitations: Invitation[];
    canInvite: boolean;
    canManageRoles?: boolean;
    onInvite: () => void;
};
export default function PeopleDirectory({ teamId, members, invitations, canInvite, canManageRoles, onInvite }: Props) {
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
                <div className="ts-list-toolbar">
                    <label className="ts-search">
                        <MagnifyingGlass size={18} />
                        <input
                            aria-label={tab === 'members' ? 'Search members' : 'Search invitations'}
                            placeholder={tab === 'members' ? 'Search by name or email…' : 'Search invitations…'}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <span className="ts-caption">
                        {tab === 'members'
                            ? `${visibleMembers.length} ${visibleMembers.length === 1 ? 'person' : 'people'}`
                            : `${visibleInvitations.length} ${visibleInvitations.length === 1 ? 'invitation' : 'invitations'}`}
                    </span>
                </div>
                {tab === 'members' ? (
                    <MembersTable members={visibleMembers} teamId={teamId} canManageRoles={canManageRoles} />
                ) : (
                    <InvitationsTable teamId={teamId} invitations={visibleInvitations} />
                )}
                {(tab === 'members' ? visibleMembers.length === 0 : visibleInvitations.length === 0) && (
                    <div className="ts-empty">
                        <Users size={28} />
                        <h2>{query ? 'No matches found' : 'No invitations waiting'}</h2>
                        <p>
                            {query
                                ? 'Try another name or email address.'
                                : 'Invite someone by email and their invitation will appear here.'}
                        </p>
                        {!query && canInvite && (
                            <button className="ts-button" onClick={onInvite}>
                                Invite a teammate
                            </button>
                        )}
                    </div>
                )}
            </section>
        </>
    );
}
