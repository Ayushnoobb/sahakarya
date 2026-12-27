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
import HRNavigation from '@/components/layout/HRNavigation';
import CommandPalette from '@/components/layout/CommandPalette';
import ProjectNavigation from '@/components/layout/ProjectNavigation';
import ProfileMenu from '@/components/layout/ProfileMenu';
import ThemeToggle from '@/components/layout/ThemeToggle';
import WorkspaceSwitcher from '@/components/layout/WorkspaceSwitcher';
import CreateProjectForm from '@/components/pages/projects/CreateProjectForm';
import Brand from '@/components/ui/Brand';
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
    const {
        props: { auth, teams = [], organizationMode = false, guestTeamIds = [], currentTeamId, hrDesk },
        url,
    } = usePage<TeamPageProps>();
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
        <div className={`teamspace sk-shell${navOpen ? ' is-nav-open' : ''}${guest ? ' is-guest' : ''}`}>
            <a className="ts-skip" href="#workspace-content">
                Skip to content
            </a>
            <aside className="sk-sidebar" id="workspace-sidebar">
                <div className="sk-sidebar-head">
                    <Link href={team ? `/teams/${team.id}/overview` : '/dashboard'} aria-label="Sahakarya home">
                        <Brand />
                    </Link>
                    <button
                        type="button"
                        className="ts-icon-button sk-sidebar-close"
                        aria-label="Close navigation"
                        onClick={() => setNavOpen(false)}
                    >
                        <X size={18} />
                    </button>
                </div>
                <button type="button" className="sk-jump" onClick={() => setOverlay('palette')}>
                    <MagnifyingGlass size={16} aria-hidden="true" />
                    <span>Search or jump to…</span>
                    <kbd>⌘K</kbd>
                </button>
                <div className="sk-sidebar-scroll">
                    <nav aria-label="Workspace navigation" className="ts-nav">
                        {team && (
                            <Link
                                href={`/teams/${team.id}/overview`}
                                className={section === 'Overview' ? 'is-active' : ''}
                                aria-current={section === 'Overview' ? 'page' : undefined}
                            >
                                <House size={18} />
                                Overview
                            </Link>
                        )}
                        <Link
                            href="/my-tasks"
                            className={section === 'My tasks' ? 'is-active' : ''}
                            aria-current={section === 'My tasks' ? 'page' : undefined}
                        >
                            <ListChecks size={18} />
                            My tasks
                        </Link>
                        {team && (
                            <Link
                                href={`/teams/${team.id}/calendar`}
                                className={section === 'Calendar' ? 'is-active' : ''}
                                aria-current={section === 'Calendar' ? 'page' : undefined}
                            >
                                <CalendarBlank size={18} />
                                Calendar
                            </Link>
                        )}
                        <Link
                            href="/dashboard"
                            className={section === 'People' ? 'is-active' : ''}
                            aria-current={section === 'People' ? 'page' : undefined}
                        >
                            <Users size={18} />
                            People
                        </Link>
                        {(hrDesk ? inOrganization : organizationMode) && (
                            <Link
                                href="/organizations"
                                className={onOrganization ? 'is-active' : ''}
                                aria-current={onOrganization ? 'page' : undefined}
                            >
                                <Buildings size={18} />
                                Organization
                            </Link>
                        )}
                        {hrDesk && inOrganization && <HRNavigation desk={hrDesk} />}
                        {team && <ProjectNavigation key={team.id} team={team} />}
                    </nav>
                    {team && auth && <ChatNavigation key={team.id} teamId={team.id} userId={auth.id} />}
                </div>
                <div className="sk-sidebar-foot">{auth && <ProfileMenu user={auth} />}</div>
            </aside>
            <button
                type="button"
                className="sk-scrim"
                aria-label="Close navigation"
                tabIndex={navOpen ? 0 : -1}
                onClick={() => setNavOpen(false)}
            />
            <div className="sk-main">
                <header className="sk-topbar">
                    <button
                        type="button"
                        className="sk-icon-action sk-menu-button"
                        aria-label="Open navigation"
                        aria-controls="workspace-sidebar"
                        aria-expanded={navOpen}
                        onClick={() => setNavOpen(true)}
                    >
                        <List size={20} />
                    </button>
                    <div className="sk-crumbs">
                        <span>
                            {(path.startsWith('/organizations') && hrDesk?.name) || team?.name || 'Your workspaces'}
                        </span>
                        <CaretRight size={12} aria-hidden="true" />
                        <strong>{section}</strong>
                    </div>
                    <div className="sk-topbar-actions">
                        <button
                            type="button"
                            className="sk-icon-action sk-topbar-search"
                            aria-label="Search and commands"
                            onClick={() => setOverlay('palette')}
                        >
                            <MagnifyingGlass size={19} />
                        </button>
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
                    className={`ts-content${section === 'Messages' ? ' ts-chat-content' : ''}${fullWidth ? ' ts-content-full-width' : ''}`}
                >
                    {team && guest && (
                        <p className="sk-guest-note" role="note">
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
    if (path.startsWith('/organizations')) return path.endsWith('/hr') ? 'HR' : 'Organization';
    if (!hasTeam) return 'New workspace';
    if (/^\/teams\/[^/]+\/overview$/.test(path)) return 'Overview';
    if (/^\/teams\/[^/]+\/calendar$/.test(path)) return 'Calendar';
    if (/^\/teams\/[^/]+\/projects(?:\/|$)/.test(path)) return 'Projects';
    if (/^\/teams\/[^/]+\/chats(?:\/|$)/.test(path)) return 'Messages';
    return 'People';
}
