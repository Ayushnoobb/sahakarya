import { Link, usePage } from '@inertiajs/react';
import useProjectOrder from './useProjectOrder';
import { useEffect, useState } from 'react';
import { ArrowLeft, Columns, ListBullets, MagnifyingGlass, Plus, UserFocus } from '@phosphor-icons/react';
import ProgressBar from '@/components/ui/ProgressBar';
import type { TeamPageProps } from '@/types/teams';
import CreateCategoryForm from './CreateCategoryForm';
import TaskForm from './TaskForm';
import TaskBoard from './TaskBoard';
import TaskList from './TaskList';
import { taskStatuses, type ProjectTasksProps, type TaskStatus } from './taskTypes';
export type { ProjectTasksProps } from './taskTypes';

export default function ProjectTasksContent({ team, project, tasks, categories, assignees }: ProjectTasksProps) {
    const {
        url,
        props: { auth },
    } = usePage<TeamPageProps>();
    const [view, setView] = useState<'board' | 'list'>('board');
    const [creating, setCreating] = useState<number | null | undefined>(undefined);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState<TaskStatus | null>(null);
    const [mine, setMine] = useState(false);
    const base = `/teams/${team.id}/projects/${project.id}`;
    const order = useProjectOrder(base, tasks ?? [], categories ?? []);
    const matching = order.tasks.filter(
        (task) =>
            `${task.title} ${task.description ?? ''}`.toLowerCase().includes(query.toLowerCase()) &&
            (!mine || task.assignee_id === auth?.id),
    );
    const visible = matching.filter((task) => !status || task.status === status);
    const filtered = !!query || !!status || mine;
    const completed = order.tasks.filter((task) => task.status === 'completed').length;
    useEffect(() => {
        const id = Number(new URLSearchParams(url.split('?')[1] ?? '').get('task'));
        if (!id) return;
        const element = document.querySelector<HTMLElement>(`[data-task-id="${id}"]`);
        if (!element) return;
        element.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        element.classList.add('ts-task-notification-target');
        return () => element.classList.remove('ts-task-notification-target');
    }, [url, view, tasks]);
    return (
        <>
            <Link href={`/teams/${team.id}/projects`} className="sk-back">
                <ArrowLeft size={14} aria-hidden="true" />
                All projects
            </Link>
            <div className="ts-page-heading sk-project-heading">
                <div>
                    <h1>{project.name}</h1>
                    {project.description && <p>{project.description}</p>}
                </div>
                <div className="ts-project-actions">
                    <div className="sk-project-progress">
                        <span>
                            <strong>{completed}</strong> of {order.tasks.length} done
                        </span>
                        <ProgressBar value={completed} total={order.tasks.length} label="Project progress" />
                    </div>
                    <button
                        className="ts-button ts-primary"
                        type="button"
                        onClick={() => setCreating(order.categories[0]?.id ?? null)}
                        aria-expanded={creating !== undefined}
                        aria-controls="create-task"
                    >
                        <Plus size={17} />
                        New task
                    </button>
                </div>
            </div>
            {creatingCategory && (
                <CreateCategoryForm action={`${base}/categories`} onClose={() => setCreatingCategory(false)} />
            )}
            {creating !== undefined && (
                <TaskForm
                    key={`${project.id}-${creating}`}
                    action={`${base}/tasks`}
                    categories={order.categories}
                    assignees={assignees ?? []}
                    initialCategory={creating}
                    onClose={() => setCreating(undefined)}
                />
            )}
            <p id="reorder-help" className="sr-only">
                Drag a handle to reorder. Use arrow keys on a focused handle to move one position.
            </p>
            <p role="status" className="ts-order-status">
                {order.message}
            </p>
            <div className="ts-task-toolbar">
                <div className="ts-task-views" role="group" aria-label="Task view">
                    <button type="button" aria-pressed={view === 'board'} onClick={() => setView('board')}>
                        <Columns size={17} />
                        Board
                    </button>
                    <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
                        <ListBullets size={17} />
                        List
                    </button>
                </div>
                <button type="button" className="sk-chip" aria-pressed={mine} onClick={() => setMine(!mine)}>
                    <UserFocus size={15} aria-hidden="true" />
                    Assigned to me
                </button>
                <span className="ts-caption">
                    {visible.length} {visible.length === 1 ? 'task' : 'tasks'}
                </span>
                <label className="ts-search ts-task-search">
                    <MagnifyingGlass size={16} aria-hidden="true" />
                    <input
                        type="search"
                        aria-label="Search tasks"
                        placeholder="Search tasks…"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
            </div>
            <div className="sk-status-filters" role="group" aria-label="Filter by status">
                <button
                    type="button"
                    className="sk-chip"
                    aria-pressed={status === null}
                    onClick={() => setStatus(null)}
                >
                    All <span>{matching.length}</span>
                </button>
                {taskStatuses.map((item) => (
                    <button
                        type="button"
                        key={item.value}
                        className="sk-chip"
                        aria-pressed={status === item.value}
                        onClick={() => setStatus(status === item.value ? null : item.value)}
                    >
                        <span className="ts-status-dot" style={{ background: item.color }} />
                        {item.label} <span>{matching.filter((task) => task.status === item.value).length}</span>
                    </button>
                ))}
            </div>
            {visible.length === 0 && (view === 'list' || filtered) && (
                <div className="ts-task-empty">
                    <h2>{filtered ? 'No matching tasks' : 'Start with your first task'}</h2>
                    <p>
                        {filtered
                            ? 'Try a different search or clear the filters.'
                            : 'Add a task, then update its status as work moves forward.'}
                    </p>
                    {filtered && (
                        <button
                            type="button"
                            className="ts-button"
                            onClick={() => {
                                setQuery('');
                                setStatus(null);
                                setMine(false);
                            }}
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            )}
            {view === 'board' ? (
                <TaskBoard
                    categories={order.categories}
                    base={base}
                    order={order}
                    tasks={visible}
                    assignees={assignees ?? []}
                    onCreate={setCreating}
                    onCreateCategory={() => setCreatingCategory(true)}
                />
            ) : (
                visible.length > 0 && (
                    <TaskList
                        order={order}
                        categories={order.categories}
                        base={base}
                        tasks={visible}
                        assignees={assignees ?? []}
                    />
                )
            )}
        </>
    );
}
