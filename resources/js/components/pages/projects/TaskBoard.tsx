import DragHandle from './DragHandle';
import type { ProjectOrder } from './useProjectOrder';
import { categoryTheme } from './categoryTheme';
import { Fragment } from 'react';
import { Plus } from '@phosphor-icons/react';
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
        <button type="button" className="ts-add-category-column" onClick={onCreateCategory}>
            <Plus size={22} aria-hidden="true" />
            <span>New category</span>
        </button>
    );
    return (
        <div className="ts-task-board" role="region" aria-label="Task board" tabIndex={0}>
            {categories.length === 0 && addCategory}
            {columns.map((category, index) => {
                const items = tasks.filter((task) => (task.category_id ?? null) === category.id);
                return (
                    <Fragment key={category.id ?? 'uncategorized'}>
                        <section
                            data-category-column={category.id ?? ''}
                            className="ts-task-column"
                            style={categoryTheme(category.color)}
                            aria-label={category.name}
                        >
                            <div className="ts-task-column-heading">
                                {category.id !== null && (
                                    <DragHandle kind="category" id={category.id} label={category.name} order={order} />
                                )}
                                <span className="ts-status-dot" style={{ background: category.color }} />
                                <h2>{category.name}</h2>
                                <span className="ts-caption">{items.length}</span>
                                <button
                                    type="button"
                                    className="ts-icon-button"
                                    aria-label={`Add task to ${category.name}`}
                                    onClick={() => onCreate(category.id)}
                                >
                                    <Plus size={16} />
                                </button>
                                {category.id !== null && (
                                    <CategoryActions category={{ ...category, id: category.id }} base={base} />
                                )}
                            </div>
                            {items.map((task) => (
                                <article
                                    className={`ts-task-card${task.status === 'completed' ? ' is-done' : ''}`}
                                    key={task.id}
                                    data-task-id={task.id}
                                >
                                    <div className="ts-task-card-top">
                                        <span className="ts-caption">#{task.id}</span>
                                        <div className="flex items-center gap-1">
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
                                    <h3>{task.title}</h3>
                                    {task.description && <p>{task.description}</p>}
                                    <TaskDetails task={task} base={base} />
                                </article>
                            ))}
                            {items.length === 0 && <p className="ts-task-column-empty">No tasks</p>}
                            <button type="button" className="sk-column-add" onClick={() => onCreate(category.id)}>
                                <Plus size={14} aria-hidden="true" />
                                Add task
                            </button>
                        </section>
                        {categories.length > 0 && index === categories.length - 1 && addCategory}
                    </Fragment>
                );
            })}
        </div>
    );
}
