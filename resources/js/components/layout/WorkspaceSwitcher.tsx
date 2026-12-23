import { Link, router } from '@inertiajs/react';
import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check, Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import type { Team } from '@/types/teams';

export default function WorkspaceSwitcher({ teams, teamId }: { teams: Team[]; teamId?: number }) {
    const [switching, setSwitching] = useState(false);
    const team = teams.find((item) => item.id === teamId);

    function selectWorkspace(id: number) {
        if (id === teamId || switching) return;
        setSwitching(true);
        router.put('/current-team', { team_id: id }, { onFinish: () => setSwitching(false) });
    }

    return (
        <Menu.Root>
            <Menu.Trigger className="ts-header-switcher" aria-label="Workspace" disabled={switching}>
                <span className="ts-team-initial" aria-hidden="true">
                    {team?.name.slice(0, 1).toUpperCase() ?? '+'}
                </span>
                <span className="ts-workspace-label">
                    <span className="ts-caption">Workspace</span>
                    <strong>
                        {switching
                            ? 'Switching…'
                            : (team?.name ?? (teams.length ? 'Select a team' : 'No workspace yet'))}
                    </strong>
                </span>
                <CaretDown size={14} aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner side="bottom" align="end" sideOffset={8} className="ts-profile-positioner">
                    <Menu.Popup className="teamspace ts-profile-popup ts-workspace-popup">
                        {teams.length > 0 ? (
                            <Menu.RadioGroup
                                value={teamId}
                                onValueChange={selectWorkspace}
                                disabled={switching}
                                aria-label="Your teams"
                                className="ts-workspace-options"
                            >
                                {teams.map((item) => (
                                    <Menu.RadioItem
                                        key={item.id}
                                        value={item.id}
                                        label={item.name}
                                        closeOnClick
                                        className="ts-profile-menu-item"
                                    >
                                        <span className="ts-team-initial" aria-hidden="true">
                                            {item.name.slice(0, 1).toUpperCase()}
                                        </span>
                                        <span className="ts-workspace-name">{item.name}</span>
                                        <Menu.RadioItemIndicator>
                                            <Check size={16} aria-hidden="true" />
                                        </Menu.RadioItemIndicator>
                                    </Menu.RadioItem>
                                ))}
                            </Menu.RadioGroup>
                        ) : (
                            <p className="ts-workspace-empty">Create a team or join your teammates.</p>
                        )}
                        <Menu.Separator className="ts-profile-menu-separator" />
                        <Menu.LinkItem render={<Link href="/teams/new" />} className="ts-profile-menu-item">
                            <Plus size={18} aria-hidden="true" />
                            Create or join a team
                        </Menu.LinkItem>
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    );
}
