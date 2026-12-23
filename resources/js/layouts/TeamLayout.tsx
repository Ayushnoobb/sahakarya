import { Link, usePage } from '@inertiajs/react';
import { Users } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import NotificationBell from '@/components/notifications/NotificationBell';
import ChatNavigation from '@/components/layout/ChatNavigation';
import ProjectNavigation from '@/components/layout/ProjectNavigation';
import ProfileMenu from '@/components/layout/ProfileMenu';
import WorkspaceSwitcher from '@/components/layout/WorkspaceSwitcher';
import type { TeamPageProps } from '@/types/teams';

export function SahakaryaBrand() {
    return <img className="ts-brand-logo" src="/brand-logo.png" alt="Sahakarya" width={180} height={60} />;
}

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
        props: { auth, teams = [] },
        url,
    } = usePage<TeamPageProps>();
    const projectsActive = /^\/teams\/[^/]+\/projects(?:[/?]|$)/.test(url);
    const chatActive = /^\/teams\/[^/]+\/chats(?:[/?]|$)/.test(url);
    const profileActive = url.split('?')[0] === '/profile';
    const team = teams.find((item) => item.id === teamId);
    return (
        <div className="teamspace ts-shell">
            <a className="ts-skip" href="#workspace-content">
                Skip to content
            </a>
            <aside className="ts-sidebar">
                <Link href="/dashboard" aria-label="Sahakarya home">
                    <SahakaryaBrand />
                </Link>
                <nav aria-label="Workspace navigation" className="ts-nav">
                    <Link
                        href="/dashboard"
                        className={teamId && !projectsActive && !profileActive && !chatActive ? 'is-active' : ''}
                        aria-current={teamId && !projectsActive && !profileActive && !chatActive ? 'page' : undefined}
                    >
                        <Users size={18} />
                        People
                    </Link>
                    {team && <ProjectNavigation key={team.id} team={team} />}
                </nav>
                <div className="ts-sidebar-bottom">
                    {team && auth && <ChatNavigation key={team.id} teamId={team.id} userId={auth.id} />}{' '}
                    {auth && <ProfileMenu user={auth} />}
                </div>
            </aside>
            <div className="ts-workspace">
                <header className="ts-topbar">
                    <span>{team?.name ?? 'Your workspaces'}</span>
                    <span className="ts-divider">/</span>
                    <strong>
                        {profileActive
                            ? 'Your profile'
                            : teamId
                              ? projectsActive
                                  ? 'Projects'
                                  : chatActive
                                    ? 'Messages'
                                    : 'People'
                              : 'Add a team'}
                    </strong>
                    <div className="ts-header-account">
                        {auth && <NotificationBell key={auth.id} userId={auth.id} />}
                        <WorkspaceSwitcher teams={teams} teamId={teamId} />
                    </div>
                </header>
                <main
                    id="workspace-content"
                    className={`ts-content${chatActive ? ' ts-chat-content' : ''}${fullWidth ? ' ts-content-full-width' : ''}`}
                >
                    {children}
                </main>
            </div>
        </div>
    );
}
