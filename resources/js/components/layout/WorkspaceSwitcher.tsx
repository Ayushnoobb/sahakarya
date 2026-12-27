import { Link, router } from '@inertiajs/react';
import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check, Key, Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import { hueStyle } from '@/lib/people';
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
            <Menu.Trigger className="ts-header-switcher" aria-label="Workspace" disabled={switching}>
                <span className="ts-team-initial" style={hueStyle(team?.name ?? '')} aria-hidden="true">
                    {team?.name.slice(0, 1).toUpperCase() ?? '+'}
                </span>
                <span className="ts-workspace-label">
                    <span className="ts-caption">{noun === 'branch' ? 'Branch' : 'Team'}</span>
                    <strong>
                        {switching
                            ? 'Switching…'
                            : (team?.name ?? (teams.length ? `Select a ${noun}` : 'No workspace yet'))}
                    </strong>
                </span>
                <CaretDown size={14} aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner side="bottom" align="end" sideOffset={8} className="ts-profile-positioner">
                    <Menu.Popup className="teamspace ts-profile-popup ts-workspace-popup">
                        {teams.length > 0 ? (
                            groups.map((group) => (
                                <Menu.RadioGroup
                                    key={group.label}
                                    value={teamId}
                                    onValueChange={selectWorkspace}
                                    disabled={switching}
                                    aria-label={group.label || 'Your teams'}
                                    className="ts-workspace-options"
                                >
                                    {group.label && <div className="sk-switcher-label">{group.label}</div>}
                                    {group.items.map((item) => (
                                        <Menu.RadioItem
                                            key={item.id}
                                            value={item.id}
                                            label={item.name}
                                            closeOnClick
                                            className="ts-profile-menu-item"
                                        >
                                            <span
                                                className="ts-team-initial"
                                                style={hueStyle(item.name)}
                                                aria-hidden="true"
                                            >
                                                {item.name.slice(0, 1).toUpperCase()}
                                            </span>
                                            <span className="ts-workspace-name">{item.name}</span>
                                            <Menu.RadioItemIndicator>
                                                <Check size={16} aria-hidden="true" />
                                            </Menu.RadioItemIndicator>
                                        </Menu.RadioItem>
                                    ))}
                                </Menu.RadioGroup>
                            ))
                        ) : (
                            <p className="ts-workspace-empty">
                                {inOrganization ? 'No branches yet.' : 'Create a team or join your teammates.'}
                            </p>
                        )}
                        <Menu.Separator className="ts-profile-menu-separator" />
                        {inOrganization ? (
                            <>
                                {(organization?.admin || !organization) && (
                                    <Menu.LinkItem
                                        render={<Link href="/organizations" />}
                                        className="ts-profile-menu-item"
                                    >
                                        <Plus size={18} aria-hidden="true" />
                                        {organization ? 'Add a branch' : 'Create your organization'}
                                    </Menu.LinkItem>
                                )}
                                <Menu.LinkItem render={<Link href="/teams/new" />} className="ts-profile-menu-item">
                                    <Key size={18} aria-hidden="true" />
                                    Join a branch with a code
                                </Menu.LinkItem>
                            </>
                        ) : (
                            <Menu.LinkItem render={<Link href="/teams/new" />} className="ts-profile-menu-item">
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
