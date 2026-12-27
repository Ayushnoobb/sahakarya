import type { PeopleTab } from './types';

const tabButton =
    '-mb-px flex cursor-pointer items-center gap-[7px] border-b-2 border-transparent px-0.5 pt-0 pb-3 text-[13.5px] font-[550] text-ink-3 aria-selected:border-brand aria-selected:font-semibold aria-selected:text-ink';
const tabCount = 'rounded-full bg-surface-3 px-[7px] py-px font-mono text-[10.5px] text-ink-2';

type Props = {
    tab: PeopleTab;
    onChange: (tab: PeopleTab) => void;
    canInvite: boolean;
    memberCount: number;
    invitationCount: number;
};
export default function PeopleTabs({ tab, onChange, canInvite, memberCount, invitationCount }: Props) {
    return (
        <div className="flex gap-[22px] border-b border-line" role="tablist" aria-label="People views">
            <button
                role="tab"
                className={tabButton}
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
                Members <span className={tabCount}>{memberCount}</span>
            </button>
            {canInvite && (
                <button
                    role="tab"
                    className={tabButton}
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
                    Invitations <span className={tabCount}>{invitationCount}</span>
                </button>
            )}
        </div>
    );
}
