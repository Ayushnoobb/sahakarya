import { Link, router } from '@inertiajs/react';
import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check, Key, Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import { hueStyle } from '@/lib/people';
import { caption, profileMenuItem, profilePopup, profilePositioner, teamInitial, workspaceName } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Team, TeamPageProps } from '@/types/teams';

export default function WorkspaceSwitcher({
    teams,
    teamId,
    organizationMode,
    organization,
}: {
    teams: Team[];
    teamId?: number;
    organizationMode: boolean;
    organization?: TeamPageProps['hrDesk'];
}) {
    const [switching, setSwitching] = useState(false);
    const team = teams.find((item) => item.id === teamId);
    // Organization accounts work in branches; individual accounts work in teams. Keep the two apart.
    const inOrganization = organizationMode || !!organization;
    const branches = teams.filter((item) => !!organization && item.organization_id === organization.organization_id);
    const others = teams.filter((item) => !branches.includes(item));
    const groups = inOrganization
        ? [
              { label: organization ? `${organization.name} · branches` : 'Branches', items: branches },
              { label: 'Personal teams', items: others },
          ].filter((group) => group.items.length > 0)
        : [{ label: '', items: teams }];
    const noun = inOrganization && (!team || branches.includes(team)) ? 'branch' : 'team';

    function selectWorkspace(id: number) {
        if (id === teamId || switching) return;
        setSwitching(true);
        router.put('/current-team', { team_id: id }, { onFinish: () => setSwitching(false) });
    }

    return (
        <Menu.Root>
            <Menu.Trigger
                className="flex items-center gap-[9px] min-w-0 ml-0 py-[5px] pr-[10px] pl-[5px] border border-line rounded-full bg-surface text-left shadow-(--shadow-sm) cursor-pointer hover:border-tint-3 data-[popup-open]:border-tint-3 max-[860px]:flex-none max-[860px]:p-1 [&>svg]:shrink-0 [&>svg]:text-ink-4 max-[860px]:[&>svg]:hidden"
                aria-label="Workspace"
                disabled={switching}
            >
                <span
                    className={cn(teamInitial, 'w-7 h-7 rounded-[50%] text-[13px]')}
                    style={hueStyle(team?.name ?? '')}
                    aria-hidden="true"
                >
                    {team?.name.slice(0, 1).toUpperCase() ?? '+'}
                </span>
                <span className="min-w-0 w-[132px] max-[860px]:hidden max-[760px]:flex-1">
                    <span className={cn(caption, 'hidden overflow-hidden text-[10px] text-ellipsis whitespace-nowrap')}>
                        {noun === 'branch' ? 'Branch' : 'Team'}
                    </span>
                    <strong className="block w-full p-0 overflow-hidden border-0 bg-transparent text-ink text-[13px] font-semibold text-ellipsis whitespace-nowrap appearance-none">
                        {switching
                            ? 'Switching…'
                            : (team?.name ?? (teams.length ? `Select a ${noun}` : 'No workspace yet'))}
                    </strong>
                </span>
                <CaretDown size={14} aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner side="bottom" align="end" sideOffset={8} className={profilePositioner}>
                    <Menu.Popup className={cn('teamspace', profilePopup, 'w-[280px]')}>
                        {teams.length > 0 ? (
                            groups.map((group) => (
                                <Menu.RadioGroup
                                    key={group.label}
                                    value={teamId}
                                    onValueChange={selectWorkspace}
                                    disabled={switching}
                                    aria-label={group.label || 'Your teams'}
                                    className="max-h-[min(320px,50vh)] overflow-y-auto"
                                >
                                    {group.label && (
                                        <div className="pt-2 px-3 pb-1 text-ink-3 text-[11px] font-[650] tracking-[0.06em] uppercase">
                                            {group.label}
                                        </div>
                                    )}
                                    {group.items.map((item) => (
                                        <Menu.RadioItem
                                            key={item.id}
                                            value={item.id}
                                            label={item.name}
                                            closeOnClick
                                            className={cn(
                                                profileMenuItem,
                                                'data-[checked]:bg-tint data-[checked]:text-brand-ink data-[checked]:data-[highlighted]:bg-tint data-[checked]:data-[highlighted]:text-brand-ink',
                                            )}
                                        >
                                            <span
                                                className={teamInitial}
                                                style={hueStyle(item.name)}
                                                aria-hidden="true"
                                            >
                                                {item.name.slice(0, 1).toUpperCase()}
                                            </span>
                                            <span className={workspaceName}>{item.name}</span>
                                            <Menu.RadioItemIndicator className="data-[checked]:bg-tint data-[checked]:text-brand-ink">
                                                <Check size={16} aria-hidden="true" />
                                            </Menu.RadioItemIndicator>
                                        </Menu.RadioItem>
                                    ))}
                                </Menu.RadioGroup>
                            ))
                        ) : (
                            <p className="p-[10px] text-ink-3 text-[12px]">
                                {inOrganization ? 'No branches yet.' : 'Create a team or join your teammates.'}
                            </p>
                        )}
                        <Menu.Separator className="h-px my-1 mx-[5px] bg-line" />
                        {inOrganization ? (
                            <>
                                {(organization?.admin || !organization) && (
                                    <Menu.LinkItem render={<Link href="/organizations" />} className={profileMenuItem}>
                                        <Plus size={18} aria-hidden="true" />
                                        {organization ? 'Add a branch' : 'Create your organization'}
                                    </Menu.LinkItem>
                                )}
                                <Menu.LinkItem render={<Link href="/teams/new" />} className={profileMenuItem}>
                                    <Key size={18} aria-hidden="true" />
                                    Join a branch with a code
                                </Menu.LinkItem>
                            </>
                        ) : (
                            <Menu.LinkItem render={<Link href="/teams/new" />} className={profileMenuItem}>
                                <Plus size={18} aria-hidden="true" />
                                Create or join a team
                            </Menu.LinkItem>
                        )}
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    );
}
