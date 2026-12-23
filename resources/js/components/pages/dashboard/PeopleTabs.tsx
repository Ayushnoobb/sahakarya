import type { PeopleTab } from './types';

type Props = {
    tab: PeopleTab;
    onChange: (tab: PeopleTab) => void;
    canInvite: boolean;
    memberCount: number;
    invitationCount: number;
};
export default function PeopleTabs({ tab, onChange, canInvite, memberCount, invitationCount }: Props) {
    return (
        <div className="ts-tabs" role="tablist" aria-label="People views">
            <button
                role="tab"
                aria-selected={tab === 'members'}
                aria-controls="people-list"
                id="members-tab"
                tabIndex={tab === 'members' ? 0 : -1}
                onKeyDown={(event) => {
                    if (canInvite && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
                        onChange('invitations');
                        document.getElementById('invitations-tab')?.focus();
                    }
                }}
                onClick={() => onChange('members')}
            >
                Members <span>{memberCount}</span>
            </button>
            {canInvite && (
                <button
                    role="tab"
                    aria-selected={tab === 'invitations'}
                    aria-controls="people-list"
                    id="invitations-tab"
                    tabIndex={tab === 'invitations' ? 0 : -1}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                            onChange('members');
                            document.getElementById('members-tab')?.focus();
                        }
                    }}
                    onClick={() => onChange('invitations')}
                >
                    Invitations <span>{invitationCount}</span>
                </button>
            )}
        </div>
    );
}
