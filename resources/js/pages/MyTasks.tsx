import { Head, Link } from '@inertiajs/react';
import { CheckCircle } from '@phosphor-icons/react';
import DueBadge from '@/components/pages/projects/DueBadge';
import { taskStatuses, type TaskStatus } from '@/components/pages/projects/taskTypes';
import TeamLayout from '@/layouts/TeamLayout';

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
            <header className="ts-page-heading">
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
                <div className="sk-panel sk-panel-empty">
                    <CheckCircle size={28} />
                    <h3>You’re all clear</h3>
                    <p>Tasks assigned to you in any workspace will line up here.</p>
                </div>
            )}
            <div className="sk-mytasks">
                {sections.map((section) => {
                    const items = all.filter((task) => sectionOf(task) === section.id);
                    if (!items.length) return null;
                    return (
                        <section key={section.id} className={`sk-panel is-${section.id}`} aria-label={section.title}>
                            <header className="sk-panel-heading">
                                <h2>{section.title}</h2>
                                <span className="ts-caption">{items.length}</span>
                            </header>
                            <ul className="sk-task-rows">
                                {items.map((task) => {
                                    const status = taskStatuses.find((item) => item.value === task.status);
                                    return (
                                        <li key={task.id}>
                                            <Link
                                                href={`/teams/${task.team_id}/projects/${task.project_id}?task=${task.id}`}
                                            >
                                                <span
                                                    className="ts-status-dot"
                                                    style={{ background: status?.color }}
                                                    title={status?.label}
                                                />
                                                <span className="sk-task-row-title">
                                                    <strong>{task.title}</strong>
                                                    <small>
                                                        {task.team} · {task.project} · {status?.label}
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
