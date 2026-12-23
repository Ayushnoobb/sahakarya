import { usePage } from '@inertiajs/react';
import useProjectOrder from './useProjectOrder';
import { useEffect, useState } from 'react';
import { Columns, ListBullets, Plus } from '@phosphor-icons/react';
import CreateCategoryForm from './CreateCategoryForm';
import TaskForm from './TaskForm';
import TaskBoard from './TaskBoard';
import TaskList from './TaskList';
import type { ProjectTasksProps } from './taskTypes';
export type { ProjectTasksProps } from './taskTypes';

export default function ProjectTasksContent({ team, project, tasks, categories, assignees }: ProjectTasksProps) {
    const { url } = usePage();
    const [view, setView] = useState<'board' | 'list'>('board');
    const [creating, setCreating] = useState<number | null | undefined>(undefined);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [query, setQuery] = useState('');
    const base = `/teams/${team.id}/projects/${project.id}`;
    const order = useProjectOrder(base, tasks ?? [], categories ?? []);
    const visible = order.tasks.filter((task) =>
        `${task.title} ${task.description ?? ''}`.toLowerCase().includes(query.toLowerCase()),
    );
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
            <div className="ts-page-heading">
                <div>
                    <h1>{project.name}</h1>
                    {project.description && <p>{project.description}</p>}
                </div>
                <div className="ts-project-actions">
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
                <span className="ts-caption">
                    {visible.length} {visible.length === 1 ? 'task' : 'tasks'}
                </span>
                <input
                    className="ts-task-search"
                    type="search"
                    aria-label="Search tasks"
                    placeholder="Search tasks…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
            </div>
            {visible.length === 0 && (view === 'list' || query) && (
                <div className="ts-task-empty">
                    <h2>{query ? 'No matching tasks' : 'Start with your first task'}</h2>
                    <p>
                        {query
                            ? 'Try a different search.'
                            : 'Add a task, then update its status as work moves forward.'}
                    </p>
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
