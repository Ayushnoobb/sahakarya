import { formatCalendarDate, useCalendar } from '@/lib/calendar';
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
import {
    button,
    buttonPrimary,
    caption,
    panel,
    panelEmpty,
    panelHeading,
    priority,
    projectGlyph,
    statusDot,
    taskRows,
    taskRowsCompact,
    taskRowTitle,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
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

const area = 'min-w-0 max-[1100px]:[grid-area:auto/span_12]';
const tileTones: Record<string, string> = {
    brand: '[--tile:#dff3a9] [--tile-accent:#c8ea6e]',
    cyan: '[--tile:#cdeefb] [--tile-accent:#7fd8f7]',
    danger: '[--tile:#ffd5cb] [--tile-accent:#ff9f8c]',
    green: '[--tile:#ffe9a8] [--tile-accent:#ffd56b]',
    muted: '[--tile:var(--surface)] [--tile-accent:#c9cbd6] [box-shadow:inset_0_0_0_1px_var(--line)]',
};
const priorityTones: Record<string, string> = {
    high: 'bg-warn-tint text-warn-ink',
    urgent: 'bg-danger-tint text-danger-ink',
};
const rowLink = 'flex items-center gap-3 rounded-[10px] p-2.5 [transition:background_0.12s] hover:bg-surface-2';

export default function OverviewContent(props: OverviewProps) {
    const calendar = useCalendar();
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
        setToday(formatCalendarDate(new Date(), calendar, { weekday: 'long', month: 'long', day: 'numeric' }));
        const hour = new Date().getHours();
        setGreeting(
            hour < 5 ? 'Working late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening',
        );
    }, [calendar]);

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
        <div
            className={cn(
                'grid grid-cols-[repeat(12,minmax(0,1fr))] gap-4 max-[1100px]:[grid-template-areas:none] max-[1100px]:[grid-template-rows:none] max-[860px]:gap-3',
                myDay
                    ? "[grid-template-areas:'hero_hero_hero_hero_hero_hero_hero_hero_ring_ring_ring_ring''t1_t1_t1_t2_t2_t2_t3_t3_t3_t4_t4_t4''day_day_day_day_day_day_day_day_day_day_day_day''mine_mine_mine_mine_mine_mine_mine_pulse_pulse_pulse_pulse_pulse''recent_recent_recent_recent_recent_recent_recent_pulse_pulse_pulse_pulse_pulse''recent_recent_recent_recent_recent_recent_recent_projects_projects_projects_projects_projects'] [grid-template-rows:auto_auto_auto_auto_1fr_auto]"
                    : "[grid-template-areas:'hero_hero_hero_hero_hero_hero_hero_hero_ring_ring_ring_ring''t1_t1_t1_t2_t2_t2_t3_t3_t3_t4_t4_t4''mine_mine_mine_mine_mine_mine_mine_pulse_pulse_pulse_pulse_pulse''recent_recent_recent_recent_recent_recent_recent_pulse_pulse_pulse_pulse_pulse''recent_recent_recent_recent_recent_recent_recent_projects_projects_projects_projects_projects'] [grid-template-rows:auto_auto_auto_1fr_auto]",
            )}
        >
            <header
                className={cn(
                    area,
                    'relative isolate flex min-h-[290px] flex-col flex-wrap items-stretch justify-between gap-10 overflow-hidden rounded-[28px] border-0 bg-[#101117] p-8 text-[#f3f3f6] shadow-(--shadow-md) [grid-area:hero] max-[860px]:min-h-0 max-[860px]:p-[22px]',
                    "before:absolute before:inset-[-30%] before:z-[-1] before:animate-[sk-drift_24s_ease-in-out_infinite_alternate] before:bg-[image:radial-gradient(28%_34%_at_16%_22%,#06b6d470,transparent_70%),radial-gradient(34%_40%_at_68%_62%,#6d3df58f,transparent_70%),radial-gradient(26%_34%_at_92%_12%,#f9731680,transparent_70%)] before:[filter:blur(34px)] before:content-['']",
                )}
            >
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                        className="rounded-full border border-[#ffffff26] bg-[#ffffff14] px-3.5 py-1.5 text-[12.5px] font-[550] whitespace-nowrap [backdrop-filter:blur(8px)]"
                        suppressHydrationWarning
                    >
                        {today || team.name}
                    </span>
                    {myDay && <HeroPunch day={myDay} returnTo={`${base}/overview`} />}
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-2.5 rounded-full border border-[#ffffff26] bg-[#ffffff14] py-[5px] pr-3.5 pl-[5px] text-[12.5px] font-semibold whitespace-nowrap text-white [backdrop-filter:blur(8px)] [transition:background_0.15s] hover:bg-[#ffffff26]"
                    >
                        <span className="inline-flex [&>*]:shadow-[0_0_0_2px_#1d1e29] [&>*+*]:-ml-2">
                            {members.slice(0, 4).map((member) => (
                                <Avatar key={member.id} name={member.name} size="sm" />
                            ))}
                        </span>
                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                    </Link>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-5">
                    <div>
                        <h1 className="m-0 font-sans text-[length:clamp(40px,5vw,64px)] leading-[1.05] font-[650] tracking-[-0.035em] [overflow-wrap:anywhere] text-white">
                            {greeting}
                            {firstName && (
                                <>
                                    ,{' '}
                                    <em className="-mr-[0.04em] bg-[image:linear-gradient(100deg,#7fe3f5,#b3a6ff_45%,#ffb37a)] bg-clip-text pr-[0.1em] text-transparent not-italic">
                                        {firstName}
                                    </em>
                                </>
                            )}
                            .
                        </h1>
                        <p className="mt-3 text-[16px] text-[#c9cbd6]">{summarize(workload)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={`${base}/projects`}
                            className={cn(
                                button,
                                buttonPrimary,
                                "bg-white text-[#101117] [backdrop-filter:blur(8px)] hover:bg-[#e9e9ee] [:root[data-theme='dark']_&]:text-[#101117] [:root[data-theme='dark']_&]:shadow-none",
                            )}
                        >
                            <FolderSimple size={17} />
                            Browse projects
                        </Link>
                        <Link
                            href="/dashboard"
                            className={cn(
                                button,
                                'border-[#ffffff2e] bg-[#ffffff14] text-white shadow-none [backdrop-filter:blur(8px)] hover:border-[#ffffff2e] hover:bg-[#ffffff26]',
                            )}
                        >
                            <Users size={17} />
                            People
                        </Link>
                    </div>
                </div>
            </header>

            <section
                className={cn(
                    area,
                    'flex flex-col rounded-[28px] bg-[#e4dcff] p-6 text-[#17132b] [grid-area:ring] max-[1100px]:grid max-[1100px]:grid-cols-[auto_minmax(0,1fr)] max-[1100px]:grid-rows-[auto_auto] max-[1100px]:content-center max-[1100px]:gap-x-7 max-[640px]:gap-x-[18px] max-[640px]:p-5',
                    "[:root[data-theme='dark']_&]:bg-[#262052] [:root[data-theme='dark']_&]:text-[#ece9ff]",
                )}
                aria-label="Team completion"
            >
                <header className="flex items-center justify-between text-[15px] font-[650] max-[1100px]:gap-3 max-[1100px]:self-end max-[1100px]:pb-3.5 max-[640px]:flex-wrap">
                    {team.name}
                    <span className="rounded-full bg-[#ffffff99] px-[11px] py-1 text-[12px] font-semibold [:root[data-theme='dark']_&]:bg-[#ffffff1f]">
                        All projects
                    </span>
                </header>
                <div className="relative mx-0 mt-3 mb-2 grid flex-1 place-items-center max-[1100px]:m-0 max-[1100px]:[grid-row:1/3]">
                    <svg
                        viewBox="0 0 120 120"
                        aria-hidden="true"
                        className="size-[170px] [transform:rotate(-90deg)] max-[1100px]:size-[132px] max-[640px]:size-[104px]"
                    >
                        <defs>
                            <linearGradient id="sk-ring-gradient" x1="0" y1="0" x2="1" y2="1">
                                <stop stopColor="#f97316" />
                                <stop offset="0.5" stopColor="#6d3df5" />
                                <stop offset="1" stopColor="#06b6d4" />
                            </linearGradient>
                        </defs>
                        <circle
                            cx="60"
                            cy="60"
                            r="52"
                            className="fill-none stroke-[#ffffff8c] [stroke-linecap:round] [stroke-width:13] [:root[data-theme='dark']_&]:stroke-[#ffffff24]"
                        />
                        <circle
                            cx="60"
                            cy="60"
                            r="52"
                            className="fill-none [stroke-linecap:round] [stroke-width:13] [transition:stroke-dashoffset_1s_var(--ease-out)]"
                            stroke="url(#sk-ring-gradient)"
                            strokeDasharray={circumference}
                            strokeDashoffset={circumference * (1 - percent / 100)}
                        />
                    </svg>
                    <div className="absolute flex flex-col items-center text-[12.5px] font-[550] max-[640px]:text-[11px]">
                        <strong className="font-sans text-[42px] leading-none font-[650] tracking-[-0.04em] max-[1100px]:text-[38px] max-[640px]:text-[28px] max-[640px]:tracking-[-0.8px]">
                            {percent}%
                        </strong>
                        complete
                    </div>
                </div>
                <footer className="flex justify-between border-t border-[#17132b1f] pt-3.5 text-[13px] max-[1100px]:self-start [:root[data-theme='dark']_&]:border-[#ffffff1f]">
                    <span>
                        <strong className="font-[650]">{doneTasks}</strong> done
                    </span>
                    <span>
                        <strong className="font-[650]">{totalTasks - doneTasks}</strong> to go
                    </span>
                </footer>
            </section>

            {tiles.map((tile) => (
                <article
                    key={tile.label}
                    className={cn(
                        'col-span-3 m-0 grid min-h-[150px] min-w-0 grid-cols-[1fr_auto] content-between items-start gap-x-2.5 gap-y-0.5 rounded-[24px] border-0 bg-[color:var(--tile,#e9e7e1)] px-[22px] py-5 text-[#15161a] [transition:transform_0.2s_var(--ease-out),box-shadow_0.2s] hover:[transform:translateY(-2px)] max-[1100px]:col-span-6 max-[860px]:min-h-[124px] max-[860px]:p-4',
                        "[:root[data-theme='dark']_&]:bg-[color-mix(in_srgb,var(--tile-accent)_11%,var(--surface))] [:root[data-theme='dark']_&]:text-[#f1f2f8] [:root[data-theme='dark']_&]:[box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--tile-accent)_22%,transparent)]",
                        tileTones[tile.tone],
                    )}
                >
                    <span className="grid size-[38px] place-items-center rounded-full bg-[#ffffffb3] text-[#15161a] [grid-column:2] [grid-row:1] [:root[data-theme='dark']_&]:bg-[color-mix(in_srgb,var(--tile-accent)_18%,transparent)] [:root[data-theme='dark']_&]:text-[color:var(--tile-accent)]">
                        <tile.icon size={19} />
                    </span>
                    <strong className="font-sans text-[64px] leading-none font-[650] tracking-[-0.04em] tabular-nums [grid-column:1/-1] [grid-row:2] max-[860px]:text-[48px] [:root[data-theme='dark']_&]:text-[color:var(--tile-accent)]">
                        {tile.value}
                    </strong>
                    <span className="self-center text-[14px] font-semibold [grid-column:1] [grid-row:1]">
                        {tile.label}
                    </span>
                </article>
            ))}

            {myDay && <MyDayCard day={myDay} returnTo={`${base}/overview`} />}

            <section className={cn(panel, area, '[grid-area:mine]')} aria-labelledby="my-tasks-heading">
                <header className={panelHeading}>
                    <h2 id="my-tasks-heading">Assigned to you</h2>
                    <span className={caption}>Next up, by due date</span>
                </header>
                {assigned.length ? (
                    <ul className={taskRows}>
                        {assigned.map((task) => {
                            const status = taskStatuses.find((item) => item.value === task.status);
                            return (
                                <li key={task.id}>
                                    <Link href={`${base}/projects/${task.project_id}?task=${task.id}`}>
                                        <span
                                            className={statusDot}
                                            style={{ background: status?.color }}
                                            title={status?.label}
                                        />
                                        <span className={cn(taskRowTitle, 'max-[640px]:basis-[calc(100%-24px)]')}>
                                            <strong>{task.title}</strong>
                                            <small>
                                                {task.project} · {status?.label}
                                            </small>
                                        </span>
                                        {(task.priority === 'high' || task.priority === 'urgent') && (
                                            <span
                                                className={cn(
                                                    priority,
                                                    priorityTones[task.priority],
                                                    'max-[640px]:ml-5',
                                                )}
                                            >
                                                {task.priority}
                                            </span>
                                        )}
                                        {task.due_date && (
                                            <DueBadge
                                                date={task.due_date}
                                                className={
                                                    task.priority === 'high' || task.priority === 'urgent'
                                                        ? undefined
                                                        : 'max-[640px]:ml-5'
                                                }
                                            />
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className={panelEmpty}>
                        <Sparkle size={26} />
                        <h3>You’re all clear</h3>
                        <p>Tasks assigned to you in {team.name} will line up here.</p>
                    </div>
                )}
            </section>

            <section className={cn(panel, area, 'flex flex-col [grid-area:pulse]')} aria-labelledby="pulse-heading">
                <header className={panelHeading}>
                    <h2 id="pulse-heading">Team pulse</h2>
                    <span className={caption}>
                        {totalTasks ? `${totalTasks} ${totalTasks === 1 ? 'task' : 'tasks'} by status` : 'No tasks yet'}
                    </span>
                </header>
                <ul className="mx-0 mt-1.5 mb-2.5 flex h-auto flex-1 list-none flex-col items-stretch justify-between gap-3.5 p-0">
                    {taskStatuses.map((status, index) => {
                        const count = statuses.find((item) => item.status === status.value)?.total ?? 0;
                        return (
                            <li
                                key={status.value}
                                className="grid h-auto min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline justify-end gap-x-3 gap-y-2"
                            >
                                <strong className="order-2 font-mono text-[12.5px] font-medium">{count}</strong>
                                <div className="order-3 flex h-2.5 min-h-0 w-full flex-1 items-end rounded-full bg-surface-2 [grid-column:1/-1]">
                                    <i
                                        className="h-full min-h-0 w-[var(--share)] origin-left animate-[sk-grow-x_0.7s_var(--ease-out)_both] rounded-full opacity-90"
                                        style={
                                            {
                                                '--share': `${(count / busiest) * 100}%`,
                                                background: status.color,
                                                animationDelay: `${index * 60}ms`,
                                            } as CSSProperties
                                        }
                                    />
                                </div>
                                <span
                                    title={status.label}
                                    className="order-1 h-auto text-left text-[13px] leading-[1.25] font-[550] text-ink-2"
                                >
                                    {status.label}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section className={cn(panel, area, '[grid-area:projects]')} aria-labelledby="projects-heading">
                <header className={panelHeading}>
                    <h2 id="projects-heading">Projects</h2>
                    <Link
                        href={`${base}/projects`}
                        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand-ink hover:underline hover:underline-offset-[3px]"
                    >
                        View all <ArrowRight size={13} />
                    </Link>
                </header>
                {projects.length ? (
                    <ul className="-mx-2.5 my-0 list-none p-0">
                        {projects.slice(0, 6).map((project) => {
                            const counts = progress.find((item) => item.project_id === project.id);
                            return (
                                <li key={project.id}>
                                    <Link href={`${base}/projects/${project.id}`} className={rowLink}>
                                        <span className={projectGlyph} style={hueStyle(project.name)}>
                                            <FolderSimple size={17} weight="fill" />
                                        </span>
                                        <span className="flex min-w-0 flex-1 flex-col gap-2">
                                            <strong className="overflow-hidden text-[13.5px] font-semibold text-ellipsis whitespace-nowrap text-ink">
                                                {project.name}
                                            </strong>
                                            <ProgressBar
                                                value={counts?.completed ?? 0}
                                                total={counts?.total ?? 0}
                                                label={`${project.name} progress`}
                                            />
                                        </span>
                                        <small className="min-w-[58px] shrink-0 overflow-hidden text-right font-mono text-[11px] text-ellipsis whitespace-nowrap text-ink-3">
                                            {counts ? `${counts.completed}/${counts.total}` : 'No tasks'}
                                        </small>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className={panelEmpty}>
                        <FolderSimple size={26} />
                        <h3>No projects yet</h3>
                        <p>Create one from the sidebar to start organizing work.</p>
                    </div>
                )}
            </section>

            <section
                className={cn(panel, area, '[grid-area:recent] max-[1100px]:order-1')}
                aria-labelledby="recent-heading"
            >
                <header className={panelHeading}>
                    <h2 id="recent-heading">Recently updated</h2>
                    <span className={caption}>Across the team</span>
                </header>
                {recent.length ? (
                    <ul className={cn(taskRows, taskRowsCompact)}>
                        {recent.map((task) => {
                            const status = taskStatuses.find((item) => item.value === task.status);
                            return (
                                <li key={task.id}>
                                    <Link href={`${base}/projects/${task.project_id}?task=${task.id}`}>
                                        <span className={statusDot} style={{ background: status?.color }} />
                                        <span className={cn(taskRowTitle, 'max-[640px]:basis-0')}>
                                            <strong>{task.title}</strong>
                                            <small>
                                                {task.project}
                                                {task.assignee ? ` · ${task.assignee}` : ''}
                                            </small>
                                        </span>
                                        <time dateTime={task.updated_at} suppressHydrationWarning>
                                            {timeAgo(task.updated_at, calendar)}
                                        </time>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className={panelEmpty}>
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
