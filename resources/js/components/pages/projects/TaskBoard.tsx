import DragHandle from './DragHandle';
import type { ProjectOrder } from './useProjectOrder';
import { categoryIconHover, categoryInk, categoryTheme } from './categoryTheme';
import { Fragment } from 'react';
import { Plus } from '@phosphor-icons/react';
import { caption, iconButton, statusDot } from '@/lib/ui';
import { cn } from '@/lib/utils';
import CategoryActions from './CategoryActions';
import TaskDetails from './TaskDetails';
import TaskActions from './TaskActions';
import { type Category, type ProjectTasksProps, type Task } from './taskTypes';

export type TaskViewProps = {
    tasks: Task[];
    categories: Category[];
    base: string;
    assignees: ProjectTasksProps['assignees'];
    order: ProjectOrder;
};
export default function TaskBoard({
    tasks,
    categories,
    base,
    assignees,
    order,
    onCreate,
    onCreateCategory,
}: TaskViewProps & { onCreate: (category: number | null) => void; onCreateCategory: () => void }) {
    const columns: { id: number | null; name: string; color: string }[] = [...categories];
    if (tasks.some((task) => task.category_id == null))
        columns.push({ id: null, name: 'Uncategorized', color: '#64748B' });
    const addCategory = (
        <button
            type="button"
            data-add-category
            className="flex min-h-[140px] flex-[0_0_var(--task-column-width)] cursor-pointer flex-col items-center justify-center gap-[10px] self-start rounded-[16px] border-[1.5px] border-dashed border-line-strong bg-transparent text-ink-3 transition-[background,border-color,color] duration-150 ease-[ease] hover:border-brand hover:bg-tint hover:text-brand-ink [.is-guest_&]:hidden!"
            onClick={onCreateCategory}
        >
            <Plus size={22} aria-hidden="true" />
            <span>New category</span>
        </button>
    );
    return (
        <div
            data-task-board
            className="flex items-start gap-[14px] overflow-x-auto pb-6 [--task-column-width:min(320px,86vw)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-brand"
            role="region"
            aria-label="Task board"
            tabIndex={0}
        >
            {categories.length === 0 && addCategory}
            {columns.map((category, index) => {
                const items = tasks.filter((task) => (task.category_id ?? null) === category.id);
                return (
                    <Fragment key={category.id ?? 'uncategorized'}>
                        <section
                            data-category-column={category.id ?? ''}
                            className="flex max-h-[calc(100vh-250px)] min-h-0 min-w-0 flex-[0_0_var(--task-column-width)] flex-col overflow-hidden rounded-[22px] bg-[color-mix(in_srgb,var(--category-color)_12%,var(--surface-3))] p-[10px] [:root[data-theme='dark']_&]:bg-[color-mix(in_srgb,var(--category-color)_7%,var(--surface-2))] [.is-guest_&]:cursor-default [.is-guest_&]:[-webkit-user-drag:none]"
                            style={categoryTheme(category.color)}
                            aria-label={category.name}
                        >
                            <div className="flex items-center gap-2 pt-1 pr-1 pb-3 pl-[6px]">
                                {category.id !== null && (
                                    <DragHandle kind="category" id={category.id} label={category.name} order={order} />
                                )}
                                <span className={statusDot} style={{ background: category.color }} />
                                <h2
                                    className={cn(
                                        'min-w-0 text-[13.5px] font-[650] tracking-[-0.15px] [overflow-wrap:anywhere]',
                                        categoryInk,
                                    )}
                                >
                                    {category.name}
                                </h2>
                                <span
                                    className={cn(
                                        caption,
                                        'rounded-full bg-[color-mix(in_srgb,var(--category-color)_16%,var(--surface))] px-2 py-px font-mono text-[11px]',
                                        categoryInk,
                                    )}
                                >
                                    {items.length}
                                </span>
                                <button
                                    type="button"
                                    className={cn(iconButton, categoryIconHover, 'ml-auto [.is-guest_&]:hidden!')}
                                    aria-label={`Add task to ${category.name}`}
                                    onClick={() => onCreate(category.id)}
                                >
                                    <Plus size={16} />
                                </button>
                                {category.id !== null && (
                                    <CategoryActions category={{ ...category, id: category.id }} base={base} />
                                )}
                            </div>
                            <div data-task-list className="min-h-0 flex-1 overflow-y-auto pr-1">
                                {items.map((task) => (
                                    <article
                                        className="group/card mb-2 rounded-[16px] border border-line bg-surface px-[14px] pt-3 pb-[14px] shadow-(--shadow-sm) [transition:border-color_0.15s,box-shadow_0.2s,transform_0.2s_var(--ease-out)] hover:[transform:translateY(-1px)] hover:border-[color-mix(in_srgb,var(--category-color)_55%,var(--line))] hover:shadow-(--shadow-md) [.is-guest_&]:cursor-default [.is-guest_&]:[-webkit-user-drag:none]"
                                        key={task.id}
                                        data-task-id={task.id}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={cn(caption, 'font-mono text-[11px] text-ink-4')}>
                                                #{task.id}
                                            </span>
                                            <div className="flex items-center gap-1 [&>button]:opacity-100 [&>button]:transition-[opacity] [&>button]:duration-150 [&>button]:ease-[ease] [&>button:disabled]:opacity-[0.55] group-hover/card:[&>button]:opacity-100 [&>button:is(:focus-visible,[data-popup-open])]:opacity-100">
                                                <DragHandle
                                                    kind="task"
                                                    id={task.id}
                                                    label={task.title}
                                                    categoryId={task.category_id}
                                                    order={order}
                                                />
                                                <TaskActions
                                                    task={task}
                                                    base={base}
                                                    categories={categories}
                                                    assignees={assignees}
                                                />
                                            </div>
                                        </div>
                                        <h3
                                            className={cn(
                                                'mt-[2px] mb-2 text-[14.5px] leading-[1.4] font-semibold tracking-[-0.1px] [overflow-wrap:anywhere]',
                                                task.status === 'completed' &&
                                                    'text-ink-3 line-through decoration-ink-4',
                                            )}
                                        >
                                            {task.title}
                                        </h3>
                                        {task.description && (
                                            <p className="mb-3 text-[13px] leading-[1.6] [overflow-wrap:anywhere] whitespace-pre-wrap text-ink-3">
                                                {task.description}
                                            </p>
                                        )}
                                        <TaskDetails task={task} base={base} categoryName={category.name} />
                                    </article>
                                ))}
                                {items.length === 0 && (
                                    <p
                                        data-column-end
                                        className="mb-2 rounded-[10px] border border-dashed border-[color-mix(in_srgb,var(--category-color)_35%,var(--surface))] py-5 text-center text-[12.5px] text-[color-mix(in_srgb,var(--category-color)_45%,var(--ink-2))]"
                                    >
                                        No tasks
                                    </p>
                                )}
                                <button
                                    type="button"
                                    data-column-end
                                    className="flex w-full items-center justify-center gap-[6px] rounded-[10px] p-2 text-[color-mix(in_srgb,var(--category-color)_45%,var(--ink-3))] transition-[background] duration-[120ms] ease-[ease] hover:bg-[color-mix(in_srgb,var(--category-color)_14%,var(--surface))] [.is-guest_&]:hidden!"
                                    onClick={() => onCreate(category.id)}
                                >
                                    <Plus size={14} aria-hidden="true" />
                                    Add task
                                </button>
                            </div>
                        </section>
                        {categories.length > 0 && index === categories.length - 1 && addCategory}
                    </Fragment>
                );
            })}
        </div>
    );
}
