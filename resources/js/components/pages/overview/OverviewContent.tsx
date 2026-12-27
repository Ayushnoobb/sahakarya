import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarCheck,
    CheckCircle,
    FolderSimple,
    ListChecks,
    Sparkle,
    Users,
    WarningCircle,
} from '@phosphor-icons/react';
import { useEffect, useState, type CSSProperties } from 'react';
import MyDayCard, { HeroPunch, type MyDay } from '@/components/pages/overview/MyDayCard';
import DueBadge from '@/components/pages/projects/DueBadge';
import { taskStatuses, type TaskStatus } from '@/components/pages/projects/taskTypes';
import Avatar from '@/components/ui/Avatar';
import ProgressBar from '@/components/ui/ProgressBar';
import { timeAgo } from '@/lib/dates';
import { hueStyle } from '@/lib/people';
import type { Team, TeamPageProps } from '@/types/teams';

export type OverviewProps = {
    team: Team;
    workload: { open: number; overdue: number; due_soon: number; completed: number };
    assigned:
        | {
              id: number;
              project_id: number;
              project: string;
              title: string;
              status: TaskStatus;
              priority: string;
              due_date: string | null;
          }[]
        | null;
    statuses: { status: TaskStatus; total: number }[] | null;
    recent:
        | {
              id: number;
              project_id: number;
              project: string;
              title: string;
              status: TaskStatus;
              assignee: string | null;
              updated_at: string;
          }[]
        | null;
    progress: { project_id: number; total: number; completed: number }[] | null;
    memberCount: number;
    myDay?: MyDay | null;
};

export default function OverviewContent(props: OverviewProps) {
    const { team, workload, memberCount, myDay } = props;
    const assigned = props.assigned ?? [];
    const statuses = props.statuses ?? [];
    const recent = props.recent ?? [];
    const progress = props.progress ?? [];
    const { auth, navigationProjects = [], chatMembers = [] } = usePage<TeamPageProps>().props;
    const members = (chatMembers ?? []).filter((member) => member.team_id === team.id);
    const [today, setToday] = useState('');
    const [greeting, setGreeting] = useState('Welcome back');
    useEffect(() => {
        setToday(new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }));
        const hour = new Date().getHours();
        setGreeting(
            hour < 5 ? 'Working late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening',
        );
    }, []);

    const base = `/teams/${team.id}`;
    const projects = (navigationProjects ?? []).filter((project) => project.team_id === team.id);
    const totalTasks = statuses.reduce((sum, item) => sum + item.total, 0);
    const doneTasks = statuses.find((item) => item.status === 'completed')?.total ?? 0;
    const firstName = auth?.name.trim().split(/\s+/)[0] ?? '';
    const tiles = [
        { label: 'Open tasks', value: workload.open, icon: ListChecks, tone: 'brand' },
        { label: 'Due this week', value: workload.due_soon, icon: CalendarCheck, tone: 'cyan' },
        { label: 'Overdue', value: workload.overdue, icon: WarningCircle, tone: workload.overdue ? 'danger' : 'muted' },
        { label: 'Completed', value: workload.completed, icon: CheckCircle, tone: 'green' },
    ];

    const percent = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const circumference = 2 * Math.PI * 52;
    const busiest = Math.max(1, ...statuses.map((item) => item.total));

    return (
        <div className={`sk-bento${myDay ? ' has-day' : ''}`}>
            <header className="sk-hero">
                <div className="sk-hero-top">
                    <span className="sk-hero-date" suppressHydrationWarning>
                        {today || team.name}
                    </span>
                    {myDay && <HeroPunch day={myDay} returnTo={`${base}/overview`} />}
                    <Link href="/dashboard" className="sk-hero-people">
                        <span className="sk-avatar-stack">
                            {members.slice(0, 4).map((member) => (
                                <Avatar key={member.id} name={member.name} size="sm" />
                            ))}
                        </span>
                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                    </Link>
                </div>
                <div className="sk-hero-bottom">
                    <div>
                        <h1>
                            {greeting}
                            {firstName && (
                                <>
                                    , <em>{firstName}</em>
                                </>
                            )}
                            .
                        </h1>
                        <p className="sk-hero-summary">{summarize(workload)}</p>
                    </div>
                    <div className="sk-hero-actions">
                        <Link href={`${base}/projects`} className="ts-button ts-primary">
                            <FolderSimple size={17} />
                            Browse projects
                        </Link>
                        <Link href="/dashboard" className="ts-button">
                            <Users size={17} />
                            People
                        </Link>
                    </div>
                </div>
            </header>

            <section className="sk-ring-card" aria-label="Team completion">
                <header>
                    {team.name}
                    <span>All projects</span>
                </header>
                <div className="sk-ring">
                    <svg viewBox="0 0 120 120" aria-hidden="true">
                        <defs>
                            <linearGradient id="sk-ring-gradient" x1="0" y1="0" x2="1" y2="1">
                                <stop stopColor="#f97316" />
                                <stop offset="0.5" stopColor="#6d3df5" />
                                <stop offset="1" stopColor="#06b6d4" />
                            </linearGradient>
                        </defs>
                        <circle cx="60" cy="60" r="52" />
                        <circle
                            cx="60"
                            cy="60"
                            r="52"
                            stroke="url(#sk-ring-gradient)"
                            strokeDasharray={circumference}
                            strokeDashoffset={circumference * (1 - percent / 100)}
                        />
                    </svg>
                    <div className="sk-ring-value">
                        <strong>{percent}%</strong>
                        complete
                    </div>
                </div>
                <footer>
                    <span>
                        <strong>{doneTasks}</strong> done
                    </span>
                    <span>
                        <strong>{totalTasks - doneTasks}</strong> to go
                    </span>
                </footer>
            </section>

            {tiles.map((tile) => (
                <article key={tile.label} className={`sk-tile is-${tile.tone}`}>
                    <span className="sk-tile-icon">
                        <tile.icon size={19} />
                    </span>
                    <strong>{tile.value}</strong>
                    <span>{tile.label}</span>
                </article>
            ))}

            {myDay && <MyDayCard day={myDay} returnTo={`${base}/overview`} />}

            <section className="sk-panel sk-area-mine" aria-labelledby="my-tasks-heading">
                <header className="sk-panel-heading">
                    <h2 id="my-tasks-heading">Assigned to you</h2>
                    <span className="ts-caption">Next up, by due date</span>
                </header>
                {assigned.length ? (
                    <ul className="sk-task-rows">
                        {assigned.map((task) => {
                            const status = taskStatuses.find((item) => item.value === task.status);
                            return (
                                <li key={task.id}>
                                    <Link href={`${base}/projects/${task.project_id}?task=${task.id}`}>
                                        <span
                                            className="ts-status-dot"
                                            style={{ background: status?.color }}
                                            title={status?.label}
                                        />
                                        <span className="sk-task-row-title">
                                            <strong>{task.title}</strong>
                                            <small>
                                                {task.project} · {status?.label}
                                            </small>
                                        </span>
                                        {(task.priority === 'high' || task.priority === 'urgent') && (
                                            <span className={`ts-priority ts-priority-${task.priority}`}>
                                                {task.priority}
                                            </span>
                                        )}
                                        {task.due_date && <DueBadge date={task.due_date} />}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="sk-panel-empty">
                        <Sparkle size={26} />
                        <h3>You’re all clear</h3>
                        <p>Tasks assigned to you in {team.name} will line up here.</p>
                    </div>
                )}
            </section>

            <section className="sk-panel sk-area-pulse" aria-labelledby="pulse-heading">
                <header className="sk-panel-heading">
                    <h2 id="pulse-heading">Team pulse</h2>
                    <span className="ts-caption">
                        {totalTasks ? `${totalTasks} ${totalTasks === 1 ? 'task' : 'tasks'} by status` : 'No tasks yet'}
                    </span>
                </header>
                <ul className="sk-bars">
                    {taskStatuses.map((status, index) => {
                        const count = statuses.find((item) => item.status === status.value)?.total ?? 0;
                        return (
                            <li key={status.value}>
                                <strong>{count}</strong>
                                <div>
                                    <i
                                        style={
                                            {
                                                '--share': `${(count / busiest) * 100}%`,
                                                background: status.color,
                                                animationDelay: `${index * 60}ms`,
                                            } as CSSProperties
                                        }
                                    />
                                </div>
                                <span title={status.label}>{status.label}</span>
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section className="sk-panel sk-area-projects" aria-labelledby="projects-heading">
                <header className="sk-panel-heading">
                    <h2 id="projects-heading">Projects</h2>
                    <Link href={`${base}/projects`} className="sk-panel-link">
                        View all <ArrowRight size={13} />
                    </Link>
                </header>
                {projects.length ? (
                    <ul className="sk-project-rows">
                        {projects.slice(0, 6).map((project) => {
                            const counts = progress.find((item) => item.project_id === project.id);
                            return (
                                <li key={project.id}>
                                    <Link href={`${base}/projects/${project.id}`}>
                                        <span className="sk-project-glyph" style={hueStyle(project.name)}>
                                            <FolderSimple size={17} weight="fill" />
                                        </span>
                                        <span className="sk-project-row-body">
                                            <strong>{project.name}</strong>
                                            <ProgressBar
                                                value={counts?.completed ?? 0}
                                                total={counts?.total ?? 0}
                                                label={`${project.name} progress`}
                                            />
                                        </span>
                                        <small>{counts ? `${counts.completed}/${counts.total}` : 'No tasks'}</small>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="sk-panel-empty">
                        <FolderSimple size={26} />
                        <h3>No projects yet</h3>
                        <p>Create one from the sidebar to start organizing work.</p>
                    </div>
                )}
            </section>

            <section className="sk-panel sk-area-recent" aria-labelledby="recent-heading">
                <header className="sk-panel-heading">
                    <h2 id="recent-heading">Recently updated</h2>
                    <span className="ts-caption">Across the team</span>
                </header>
                {recent.length ? (
                    <ul className="sk-task-rows is-compact">
                        {recent.map((task) => {
                            const status = taskStatuses.find((item) => item.value === task.status);
                            return (
                                <li key={task.id}>
                                    <Link href={`${base}/projects/${task.project_id}?task=${task.id}`}>
                                        <span className="ts-status-dot" style={{ background: status?.color }} />
                                        <span className="sk-task-row-title">
                                            <strong>{task.title}</strong>
                                            <small>
                                                {task.project}
                                                {task.assignee ? ` · ${task.assignee}` : ''}
                                            </small>
                                        </span>
                                        <time dateTime={task.updated_at} suppressHydrationWarning>
                                            {timeAgo(task.updated_at)}
                                        </time>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="sk-panel-empty">
                        <ListChecks size={26} />
                        <h3>Nothing has moved yet</h3>
                        <p>New and updated tasks from every project show up here.</p>
                    </div>
                )}
            </section>
        </div>
    );
}

function summarize(workload: OverviewProps['workload']) {
    if (!workload.open) return 'Nothing is waiting on you right now.';
    const open = `${workload.open} open ${workload.open === 1 ? 'task' : 'tasks'}`;
    if (workload.overdue)
        return `You have ${open}, and ${workload.overdue} ${workload.overdue === 1 ? 'is' : 'are'} overdue.`;
    if (workload.due_soon) return `You have ${open}, with ${workload.due_soon} due this week.`;
    return `You have ${open}, and nothing is due this week.`;
}
