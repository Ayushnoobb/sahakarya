import { Head, Link } from '@inertiajs/react';
import { CheckCircle } from '@phosphor-icons/react';
import DueBadge from '@/components/pages/projects/DueBadge';
import { taskStatuses, type TaskStatus } from '@/components/pages/projects/taskTypes';
import TeamLayout from '@/layouts/TeamLayout';
import {
    caption,
    pageHeading,
    panel,
    panelEmpty,
    panelHeading,
    priority,
    priorityLevel,
    statusDot,
    taskRowTitle,
    taskRows,
} from '@/lib/ui';
import { cn } from '@/lib/utils';

type MyTask = {
    id: number;
    project_id: number;
    project: string;
    team_id: number;
    team: string;
    title: string;
    status: TaskStatus;
    priority: string;
    due_date: string | null;
};

const sections = [
    { id: 'overdue', title: 'Overdue' },
    { id: 'today', title: 'Today' },
    { id: 'week', title: 'Next 7 days' },
    { id: 'later', title: 'Later' },
    { id: 'none', title: 'No due date' },
] as const;

export default function MyTasks({ tasks, teamId, today }: { tasks: MyTask[] | null; teamId: number; today: string }) {
    const all = tasks ?? [];
    const weekEnd = addDays(today, 7);
    const sectionOf = (task: MyTask) => {
        if (!task.due_date) return 'none';
        const due = task.due_date.slice(0, 10);
        if (due < today) return 'overdue';
        if (due === today) return 'today';
        return due <= weekEnd ? 'week' : 'later';
    };
    const workspaces = new Set(all.map((task) => task.team_id)).size;
    return (
        <TeamLayout teamId={teamId || undefined}>
            <Head title="My tasks" />
            <header className={pageHeading}>
                <div>
                    <h1>My tasks</h1>
                    <p>
                        {all.length
                            ? `${all.length} open ${all.length === 1 ? 'task' : 'tasks'} across ${workspaces} ${workspaces === 1 ? 'workspace' : 'workspaces'}.`
                            : 'Everything assigned to you, from every workspace.'}
                    </p>
                </div>
            </header>
            {!all.length && (
                <div className={cn(panelEmpty, panel)}>
                    <CheckCircle size={28} />
                    <h3>You’re all clear</h3>
                    <p>Tasks assigned to you in any workspace will line up here.</p>
                </div>
            )}
            <div className="grid gap-4">
                {sections.map((section) => {
                    const items = all.filter((task) => sectionOf(task) === section.id);
                    if (!items.length) return null;
                    return (
                        <section key={section.id} className={panel} aria-label={section.title}>
                            <header className={cn(panelHeading, section.id === 'overdue' && '[&_h2]:text-danger-ink')}>
                                <h2>{section.title}</h2>
                                <span className={caption}>{items.length}</span>
                            </header>
                            <ul className={taskRows}>
                                {items.map((task) => {
                                    const status = taskStatuses.find((item) => item.value === task.status);
                                    const flagged = task.priority === 'high' || task.priority === 'urgent';
                                    return (
                                        <li key={task.id}>
                                            <Link
                                                href={`/teams/${task.team_id}/projects/${task.project_id}?task=${task.id}`}
                                            >
                                                <span
                                                    className={statusDot}
                                                    style={{ background: status?.color }}
                                                    title={status?.label}
                                                />
                                                <span
                                                    className={cn(taskRowTitle, 'max-[640px]:basis-[calc(100%-24px)]')}
                                                >
                                                    <strong>{task.title}</strong>
                                                    <small>
                                                        {task.team} · {task.project} · {status?.label}
                                                    </small>
                                                </span>
                                                {flagged && (
                                                    <span
                                                        className={cn(
                                                            priority,
                                                            priorityLevel,
                                                            priorityLevel[task.priority],
                                                            'max-[640px]:ml-5',
                                                        )}
                                                    >
                                                        {task.priority}
                                                    </span>
                                                )}
                                                {task.due_date && (
                                                    <DueBadge
                                                        date={task.due_date}
                                                        teamId={task.team_id}
                                                        className={flagged ? undefined : 'max-[640px]:ml-5'}
                                                    />
                                                )}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    );
                })}
            </div>
        </TeamLayout>
    );
}

function addDays(day: string, days: number) {
    const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}
