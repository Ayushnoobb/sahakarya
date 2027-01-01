import { Link, usePage } from '@inertiajs/react';
import {
    Buildings,
    CalendarBlank,
    CaretRight,
    Eye,
    House,
    List,
    ListChecks,
    MagnifyingGlass,
    Users,
    X,
} from '@phosphor-icons/react';
import { useEffect, useState, type ReactNode } from 'react';
import NotificationBell from '@/components/notifications/NotificationBell';
import ChatNavigation from '@/components/layout/ChatNavigation';
import CalendarSwitcher from '@/components/layout/CalendarSwitcher';
import { calendarScope } from '@/lib/calendar';
import Clock from '@/components/layout/Clock';
import HRNavigation from '@/components/layout/HRNavigation';
import CommandPalette from '@/components/layout/CommandPalette';
import ExpenseNavigation from '@/components/layout/ExpenseNavigation';
import LeadNavigation from '@/components/layout/LeadNavigation';
import ProjectNavigation from '@/components/layout/ProjectNavigation';
import ProfileMenu from '@/components/layout/ProfileMenu';
import ThemeToggle from '@/components/layout/ThemeToggle';
import WorkspaceSwitcher from '@/components/layout/WorkspaceSwitcher';
import CreateProjectForm from '@/components/pages/projects/CreateProjectForm';
import Brand from '@/components/ui/Brand';
import { iconAction, iconButton, navItem, navItemActive, navItemIdle } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';

export { default as SahakaryaBrand } from '@/components/ui/Brand';

export default function TeamLayout({
    children,
    teamId,
    fullWidth,
}: {
    children: ReactNode;
    teamId?: number;
    fullWidth?: boolean;
}) {
    const { props, url } = usePage<TeamPageProps>();
    const { auth, teams = [], organizationMode = false, guestTeamIds = [], currentTeamId, hrDesk, teamModules } = props;
    const calendar = calendarScope(props, url, teamId);
    const [navOpen, setNavOpen] = useState(false);
    const [overlay, setOverlay] = useState<'palette' | 'project' | null>(null);
    const path = url.split(/[?#]/)[0];
    const onOrganizationPage = path.startsWith('/organizations');
    const branches = teams.filter((item) => !!hrDesk && item.organization_id === hrDesk.organization_id);
    const lastOpened = teams.find((item) => item.id === currentTeamId);
    // Pages outside a workspace keep the sidebar of the workspace last opened; organization pages prefer a branch.
    const team =
        teams.find((item) => item.id === teamId) ??
        (teamId || path === '/teams/new'
            ? undefined
            : onOrganizationPage && !branches.includes(lastOpened as (typeof teams)[number])
              ? (branches[0] ?? lastOpened ?? teams[0])
              : (lastOpened ?? teams[0]));
    // A module shows unless the workspace's plan leaves it out.
    const has = (module: string) => !team || !teamModules?.[team.id] || teamModules[team.id].includes(module);
    // HR belongs to the organization, so it stays out of the way inside a personal team.
    const inOrganization =
        onOrganizationPage ||
        !team ||
        branches.length === 0 ||
        (!!hrDesk && team.organization_id === hrDesk.organization_id);
    const section = sectionFor(path, !!teamId);
    const onOrganization = section === 'Organization';
    const guest = !!teamId && !!team && (guestTeamIds ?? []).includes(team.id);

    useEffect(() => setNavOpen(false), [url]);
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOverlay((current) => (current === 'palette' ? null : 'palette'));
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <div
            className={cn(
                'teamspace grid grid-cols-[292px_minmax(0,1fr)] min-h-screen bg-bg max-[860px]:block',
                guest && 'is-guest',
            )}
        >
            <a
                className="fixed -top-[100px] left-[15px] z-30 p-3 border border-brand bg-surface focus:top-[15px]"
                href="#workspace-content"
            >
                Skip to content
            </a>
            <aside
                className={cn(
                    'sticky top-3 z-20 flex flex-col h-[calc(100dvh-24px)] mt-3 mr-0 mb-3 ml-3 pt-[18px] px-3 pb-3 overflow-hidden border border-line rounded-[26px] bg-bg-side shadow-(--shadow-sm)',
                    'max-[860px]:fixed max-[860px]:top-0 max-[860px]:right-auto max-[860px]:bottom-0 max-[860px]:left-0 max-[860px]:z-40 max-[860px]:w-[min(300px,86vw)] max-[860px]:h-dvh max-[860px]:m-0 max-[860px]:rounded-[0_26px_26px_0]',
                    navOpen
                        ? 'max-[860px]:[transform:none] max-[860px]:visible max-[860px]:[transition:transform_0.28s_var(--ease-out)]'
                        : 'max-[860px]:[transform:translateX(-102%)] max-[860px]:invisible max-[860px]:[transition:transform_0.28s_var(--ease-out),visibility_0s_0.28s]',
                )}
                id="workspace-sidebar"
            >
                <div className="flex items-center justify-between pt-1 px-2 pb-4">
                    <Link
                        className="rounded-[8px]"
                        href={team ? `/teams/${team.id}/overview` : '/dashboard'}
                        aria-label="Sahakarya home"
                    >
                        <Brand />
                    </Link>
                    <button
                        type="button"
                        className={cn(iconButton, 'hidden max-[860px]:grid')}
                        aria-label="Close navigation"
                        onClick={() => setNavOpen(false)}
                    >
                        <X size={18} />
                    </button>
                </div>
                <button
                    type="button"
                    className="flex items-center gap-[9px] w-full py-[9px] px-[14px] border border-line rounded-full bg-surface-2 text-ink-3 text-left shadow-none [transition:border-color_0.15s,color_0.15s] hover:border-tint-3 hover:text-ink [&>span]:flex-1 [:root[data-theme='dark']_&]:bg-surface [:root[data-theme='dark']_&]:shadow-(--shadow-sm)"
                    onClick={() => setOverlay('palette')}
                >
                    <MagnifyingGlass size={16} aria-hidden="true" />
                    <span>Search or jump to…</span>
                    <kbd>⌘K</kbd>
                </button>
                <div className="flex-1 min-h-0 mt-[14px] -mx-[6px] mb-0 py-0 px-[6px] overflow-y-auto">
                    <nav
                        aria-label="Workspace navigation"
                        className="flex flex-col flex-nowrap gap-[2px] m-0 p-0 max-[760px]:col-span-full"
                    >
                        {team && (
                            <Link
                                href={`/teams/${team.id}/overview`}
                                className={cn(
                                    navItem,
                                    'py-[9px] px-[14px] text-[13.5px]',
                                    section === 'Overview' ? navItemActive : navItemIdle,
                                )}
                                aria-current={section === 'Overview' ? 'page' : undefined}
                            >
                                <House size={18} />
                                Overview
                            </Link>
                        )}
                        <Link
                            href="/my-tasks"
                            className={cn(
                                navItem,
                                'py-[9px] px-[14px] text-[13.5px]',
                                section === 'My tasks' ? navItemActive : navItemIdle,
                            )}
                            aria-current={section === 'My tasks' ? 'page' : undefined}
                        >
                            <ListChecks size={18} />
                            My tasks
                        </Link>
                        {team && has('calendar') && (
                            <Link
                                href={`/teams/${team.id}/calendar`}
                                className={cn(
                                    navItem,
                                    'py-[9px] px-[14px] text-[13.5px]',
                                    section === 'Calendar' ? navItemActive : navItemIdle,
                                )}
                                aria-current={section === 'Calendar' ? 'page' : undefined}
                            >
                                <CalendarBlank size={18} />
                                Calendar
                            </Link>
                        )}
                        {team?.organization_id && has('expenses') && (
                            <ExpenseNavigation key={`expenses-${team.id}`} team={team} />
                        )}
                        {team?.organization_id && has('leads') && (
                            <LeadNavigation key={`leads-${team.id}`} team={team} />
                        )}
                        <Link
                            href="/dashboard"
                            className={cn(
                                navItem,
                                'py-[9px] px-[14px] text-[13.5px]',
                                section === 'People' ? navItemActive : navItemIdle,
                            )}
                            aria-current={section === 'People' ? 'page' : undefined}
                        >
                            <Users size={18} />
                            People
                        </Link>
                        {(hrDesk ? inOrganization : organizationMode) && (
                            <Link
                                href="/organizations"
                                className={cn(
                                    navItem,
                                    'py-[9px] px-[14px] text-[13.5px]',
                                    onOrganization ? navItemActive : navItemIdle,
                                )}
                                aria-current={onOrganization ? 'page' : undefined}
                            >
                                <Buildings size={18} />
                                Organization
                            </Link>
                        )}
                        {hrDesk && inOrganization && (hrDesk.modules ?? ['hr']).includes('hr') && (
                            <HRNavigation desk={hrDesk} />
                        )}
                        {team && <ProjectNavigation key={team.id} team={team} />}
                    </nav>
                    {team && auth && has('chat') && <ChatNavigation key={team.id} teamId={team.id} userId={auth.id} />}
                </div>
                <div className="mt-0 -mx-3 -mb-3 p-2 border-t border-line">{auth && <ProfileMenu user={auth} />}</div>
            </aside>
            <button
                type="button"
                className={cn(
                    'hidden max-[860px]:fixed max-[860px]:inset-0 max-[860px]:z-[35] max-[860px]:block max-[860px]:bg-[#05071080] max-[860px]:[transition:opacity_0.25s]',
                    navOpen
                        ? 'max-[860px]:opacity-100 max-[860px]:pointer-events-auto'
                        : 'max-[860px]:opacity-0 max-[860px]:pointer-events-none',
                )}
                aria-label="Close navigation"
                tabIndex={navOpen ? 0 : -1}
                onClick={() => setNavOpen(false)}
            />
            <div className="min-w-0">
                <header className="sticky top-0 z-[15] flex items-center gap-3 h-[68px] py-0 px-8 border-b-0 bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] [backdrop-filter:saturate(1.6)_blur(14px)] max-[1100px]:px-6 max-[860px]:gap-[6px] max-[860px]:h-[60px] max-[860px]:px-3">
                    <button
                        type="button"
                        className={cn(iconAction, 'hidden max-[860px]:grid')}
                        aria-label="Open navigation"
                        aria-controls="workspace-sidebar"
                        aria-expanded={navOpen}
                        onClick={() => setNavOpen(true)}
                    >
                        <List size={20} />
                    </button>
                    <div className="flex items-center gap-2 min-w-0 text-ink-3 text-[13px] [&>svg]:shrink-0 [&>svg]:text-ink-4 max-[860px]:[&>svg]:hidden">
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap max-[860px]:hidden">
                            {(path.startsWith('/organizations') && hrDesk?.name) || team?.name || 'Your workspaces'}
                        </span>
                        <CaretRight size={12} aria-hidden="true" />
                        <strong className="text-ink font-semibold whitespace-nowrap max-[860px]:text-[15px]">
                            {section}
                        </strong>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                        <button
                            type="button"
                            className={cn(iconAction, 'hidden max-[860px]:grid')}
                            aria-label="Search and commands"
                            onClick={() => setOverlay('palette')}
                        >
                            <MagnifyingGlass size={19} />
                        </button>
                        <Clock />
                        {(calendar.endpoint || team || /^\/organizations\/\d+/.test(path)) && (
                            <CalendarSwitcher scope={calendar} />
                        )}
                        <ThemeToggle />
                        {auth && <NotificationBell key={auth.id} userId={auth.id} />}
                        <WorkspaceSwitcher
                            teams={teams}
                            teamId={team?.id}
                            organizationMode={organizationMode}
                            organization={hrDesk}
                        />
                    </div>
                </header>
                <main
                    id="workspace-content"
                    className={cn(
                        'w-full max-w-[1560px] m-auto pt-7 px-[clamp(20px,3vw,44px)] pb-16 animate-[sk-rise_0.4s_var(--ease-out)_both]',
                        section === 'Messages' && 'p-5 animate-none max-[860px]:p-0',
                        fullWidth && 'max-w-none',
                    )}
                >
                    {team && guest && (
                        <p
                            className="flex items-center gap-[9px] mb-[18px] py-[10px] px-[14px] rounded-[12px] bg-warn-tint text-warn-ink text-[13px] font-[550]"
                            role="note"
                        >
                            <Eye size={16} aria-hidden="true" />
                            You’re a guest in {team.name}: you can view everything and chat, but not change projects or
                            tasks.
                        </p>
                    )}
                    {children}
                </main>
            </div>
            {overlay === 'palette' && (
                <CommandPalette
                    teamId={team?.id}
                    onClose={() => setOverlay((current) => (current === 'palette' ? null : current))}
                    onCreateProject={() => setOverlay('project')}
                />
            )}
            {overlay === 'project' && team && (
                <CreateProjectForm teamId={team.id} teamName={team.name} onClose={() => setOverlay(null)} />
            )}
        </div>
    );
}

function sectionFor(path: string, hasTeam: boolean) {
    if (path === '/profile') return 'Your profile';
    if (path === '/my-tasks') return 'My tasks';
    if (path.startsWith('/organization-invitations')) return 'Invitation';
    if (path.startsWith('/organizations')) return path.includes('/hr') ? 'HR' : 'Organization';
    if (!hasTeam) return 'New workspace';
    if (/^\/teams\/[^/]+\/overview$/.test(path)) return 'Overview';
    if (/^\/teams\/[^/]+\/calendar$/.test(path)) return 'Calendar';
    if (/^\/teams\/[^/]+\/projects(?:\/|$)/.test(path)) return 'Projects';
    if (/^\/teams\/[^/]+\/chats(?:\/|$)/.test(path)) return 'Messages';
    if (/^\/teams\/[^/]+\/transaction(?:s|-overview)(?:\/|$)/.test(path)) return 'Expenses';
    if (/^\/teams\/[^/]+\/lead(?:s|-stages|-fields)(?:\/|$)/.test(path)) return 'Leads';
    return 'People';
}
