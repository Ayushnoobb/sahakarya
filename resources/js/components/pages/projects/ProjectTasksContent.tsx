import { Link, usePage } from '@inertiajs/react';
import useProjectOrder from './useProjectOrder';
import { useEffect, useState } from 'react';
import { ArrowLeft, ChartBar, Columns, ListBullets, MagnifyingGlass, Plus, UserFocus } from '@phosphor-icons/react';
import ProgressBar from '@/components/ui/ProgressBar';
import { button, buttonPrimary, caption, pageHeading, search, statusDot } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import CreateCategoryForm from './CreateCategoryForm';
import ProjectOverview from './ProjectOverview';
import TaskForm from './TaskForm';
import TaskBoard from './TaskBoard';
import TaskList from './TaskList';
import { type ProjectTasksProps } from './taskTypes';
export type { ProjectTasksProps } from './taskTypes';

const viewButton =
    'flex cursor-pointer items-center gap-[7px] rounded-[8px] px-3 py-[6px] text-[13px] font-[550] text-ink-3 aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-(--shadow-sm)';
const chip =
    "group inline-flex h-8 shrink-0 items-center gap-[7px] rounded-full border border-line-strong bg-surface px-[11px] whitespace-nowrap text-ink-2 transition-[background,border-color,color] duration-[120ms] ease-[ease] aria-[pressed=false]:hover:border-ink-4 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white [:root[data-theme='dark']_&]:aria-pressed:border-brand [:root[data-theme='dark']_&]:aria-pressed:bg-tint [:root[data-theme='dark']_&]:aria-pressed:text-brand-ink";
const chipCount =
    "font-mono text-[11px] text-ink-4 group-aria-pressed:text-[#ffffffb3] [:root[data-theme='dark']_&]:group-aria-pressed:text-brand-ink";
const notificationTarget = ['outline-2', 'outline-offset-[3px]', 'outline-brand', 'animate-[sk-ping_1.6s_ease-out_2]'];

export default function ProjectTasksContent({ team, project, tasks, categories, assignees }: ProjectTasksProps) {
    const {
        url,
        props: { auth },
    } = usePage<TeamPageProps>();
    const [view, setView] = useState<'board' | 'list' | 'overview'>('board');
    const [creating, setCreating] = useState<number | null | undefined>(undefined);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<number | null | 'uncategorized'>(null);
    const [mine, setMine] = useState(false);
    const base = `/teams/${team.id}/projects/${project.id}`;
    const order = useProjectOrder(base, tasks ?? [], categories ?? []);
    const matching = order.tasks.filter(
        (task) =>
            `${task.title} ${task.description ?? ''}`.toLowerCase().includes(query.toLowerCase()) &&
            (!mine || task.assignee_id === auth?.id),
    );
    const visible = matching
        .filter(
            (task) =>
                category === null ||
                (category === 'uncategorized' ? task.category_id === null : task.category_id === category),
        )
        .sort((a, b) => Number(isUrgentOpen(b)) - Number(isUrgentOpen(a)));
    const filtered = !!query || category !== null || mine;
    const completed = order.tasks.filter((task) => task.status === 'completed').length;
    useEffect(() => {
        const id = Number(new URLSearchParams(url.split('?')[1] ?? '').get('task'));
        if (!id) return;
        const element = document.querySelector<HTMLElement>(`[data-task-id="${id}"]`);
        if (!element) return;
        element.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        element.classList.add(...notificationTarget);
        return () => element.classList.remove(...notificationTarget);
    }, [url, view, tasks]);
    return (
        <>
            <Link
                href={`/teams/${team.id}/projects`}
                className="mb-[14px] inline-flex items-center gap-[6px] text-[13px] font-[550] text-ink-3 hover:text-brand-ink"
            >
                <ArrowLeft size={14} aria-hidden="true" />
                All projects
            </Link>
            <div className={pageHeading}>
                <div>
                    <h1>{project.name}</h1>
                    {project.description && <p>{project.description}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-[18px] max-[860px]:w-full max-[860px]:justify-between">
                    <div className="flex w-[180px] flex-col gap-[7px] text-[12.5px] text-ink-3 max-[520px]:w-[130px]">
                        <span>
                            <strong className="font-[650] text-ink">{completed}</strong> of {order.tasks.length} done
                        </span>
                        <ProgressBar value={completed} total={order.tasks.length} label="Project progress" />
                    </div>
                    <button
                        className={cn(
                            button,
                            buttonPrimary,
                            "max-[760px]:text-[11px] !text-white hover:bg-brand-strong [:root[data-theme='dark']_&]:!text-white [.is-guest_&]:hidden!",
                        )}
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
            <p role="status" className="text-[12px] text-ink-3 [&:not(:empty)]:mb-[10px]">
                {order.message}
            </p>
            <div className="mb-3 flex flex-wrap items-center gap-3">
                <div className="flex gap-[2px] rounded-[11px] bg-surface-3 p-[3px]" role="group" aria-label="Task view">
                    <button
                        type="button"
                        className={viewButton}
                        aria-pressed={view === 'board'}
                        onClick={() => setView('board')}
                    >
                        <Columns size={17} />
                        Board
                    </button>
                    <button
                        type="button"
                        className={viewButton}
                        aria-pressed={view === 'list'}
                        onClick={() => setView('list')}
                    >
                        <ListBullets size={17} />
                        List
                    </button>
                    <button
                        type="button"
                        className={viewButton}
                        aria-pressed={view === 'overview'}
                        onClick={() => setView('overview')}
                    >
                        <ChartBar size={17} />
                        Overview
                    </button>
                </div>
                {view !== 'overview' && (
                    <>
                        <button type="button" className={chip} aria-pressed={mine} onClick={() => setMine(!mine)}>
                            <UserFocus size={15} aria-hidden="true" />
                            Assigned to me
                        </button>
                        <span className={caption}>
                            {visible.length} {visible.length === 1 ? 'task' : 'tasks'}
                        </span>
                        <label
                            className={cn(
                                search,
                                'ml-auto w-60 max-w-full text-[13px] max-[860px]:ml-0 max-[860px]:w-full',
                            )}
                        >
                            <MagnifyingGlass size={16} aria-hidden="true" />
                            <input
                                type="search"
                                aria-label="Search tasks"
                                placeholder="Search tasks…"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </label>
                    </>
                )}
            </div>
            {view === 'overview' && <ProjectOverview tasks={order.tasks} categories={order.categories} />}
            <div
                hidden={view === 'overview'}
                className="mb-[18px] flex gap-[6px] overflow-x-auto pb-1"
                role="group"
                aria-label="Filter by category"
            >
                <button
                    type="button"
                    className={chip}
                    aria-pressed={category === null}
                    onClick={() => setCategory(null)}
                >
                    All <span className={chipCount}>{matching.length}</span>
                </button>
                {categories.map((item) => (
                    <button
                        type="button"
                        key={item.id}
                        className={chip}
                        aria-pressed={category === item.id}
                        onClick={() => setCategory(category === item.id ? null : item.id)}
                    >
                        <span className={statusDot} style={{ background: item.color }} />
                        {item.name}{' '}
                        <span className={chipCount}>
                            {matching.filter((task) => task.category_id === item.id).length}
                        </span>
                    </button>
                ))}
                {order.tasks.some((task) => task.category_id === null) && (
                    <button
                        type="button"
                        className={chip}
                        aria-pressed={category === 'uncategorized'}
                        onClick={() => setCategory(category === 'uncategorized' ? null : 'uncategorized')}
                    >
                        Uncategorized{' '}
                        <span className={chipCount}>{matching.filter((task) => task.category_id === null).length}</span>
                    </button>
                )}
            </div>
            {view !== 'overview' && visible.length === 0 && (view === 'list' || filtered) && (
                <div className="py-9 text-center">
                    <h2 className="text-[16px] font-semibold tracking-[-0.15px]">
                        {filtered ? 'No matching tasks' : 'Start with your first task'}
                    </h2>
                    <p className="mt-[5px] text-[13px] text-ink-3">
                        {filtered
                            ? 'Try a different search or clear the filters.'
                            : 'Add a task, then update its status as work moves forward.'}
                    </p>
                    {filtered && (
                        <button
                            type="button"
                            className={cn(button, 'mt-[14px]')}
                            onClick={() => {
                                setQuery('');
                                setCategory(null);
                                setMine(false);
                            }}
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            )}
            {view === 'overview' ? null : view === 'board' ? (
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

function isUrgentOpen(task: ProjectTasksProps['tasks'][number]) {
    return task.priority === 'urgent' && task.status !== 'completed';
}
