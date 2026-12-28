import DragHandle from './DragHandle';
import { categoryTheme } from './categoryTheme';
import TaskDetails from './TaskDetails';
import TaskActions from './TaskActions';
import TaskCategoryMenu from './TaskCategoryMenu';
import type { TaskViewProps } from './TaskBoard';
import { caption } from '@/lib/ui';
import { cn } from '@/lib/utils';

export default function TaskList({ tasks, categories, base, assignees, order }: TaskViewProps) {
    return (
        <ul data-task-list className="m-0 flex list-none flex-col gap-[10px] p-0" aria-label="Tasks">
            {tasks.map((task) => (
                <li
                    key={task.id}
                    data-task-id={task.id}
                    className="rounded-[16px] border border-l-[3px] border-line border-l-[color:var(--category-color)] bg-surface px-[18px] py-4 shadow-(--shadow-sm) [transition:border-color_0.15s,box-shadow_0.2s,transform_0.2s_var(--ease-out)] hover:border-[color-mix(in_srgb,var(--category-color)_55%,var(--line))] hover:shadow-(--shadow-md) [.is-guest_&]:cursor-default [.is-guest_&]:[-webkit-user-drag:none]"
                    style={categoryTheme(categories.find((category) => category.id === task.category_id)?.color)}
                >
                    <div className="flex items-center gap-3 max-[600px]:flex-wrap max-[600px]:gap-2">
                        <DragHandle
                            kind="task"
                            id={task.id}
                            label={task.title}
                            categoryId={task.category_id}
                            list
                            order={order}
                        />
                        <span className={cn(caption, 'shrink-0 font-mono text-[11px] text-ink-4')}>#{task.id}</span>
                        <h3
                            className={cn(
                                'min-w-0 flex-1 text-[14px] font-semibold [overflow-wrap:anywhere] max-[600px]:basis-[calc(100%-55px)]',
                                task.status === 'completed' && 'text-ink-3 line-through decoration-ink-4',
                            )}
                        >
                            {task.title}
                        </h3>
                        <TaskCategoryMenu task={task} categories={categories} base={base} />
                        <TaskActions task={task} base={base} categories={categories} assignees={assignees} />
                    </div>
                    {task.description && (
                        <p className="mt-2 max-w-[600px] text-[12px] [overflow-wrap:anywhere] whitespace-pre-wrap text-ink-3">
                            {task.description}
                        </p>
                    )}
                    <TaskDetails
                        task={task}
                        base={base}
                        categoryName={
                            categories.find((category) => category.id === task.category_id)?.name ?? 'Uncategorized'
                        }
                    />
                </li>
            ))}
        </ul>
    );
}
