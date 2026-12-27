import DragHandle from './DragHandle';
import { categoryTheme } from './categoryTheme';
import TaskDetails from './TaskDetails';
import TaskActions from './TaskActions';
import TaskCategoryMenu from './TaskCategoryMenu';
import type { TaskViewProps } from './TaskBoard';

export default function TaskList({ tasks, categories, base, assignees, order }: TaskViewProps) {
    return (
        <ul data-task-list className="ts-task-list" aria-label="Tasks">
            {tasks.map((task) => (
                <li
                    key={task.id}
                    data-task-id={task.id}
                    className={`ts-task-list-item${task.status === 'completed' ? ' is-done' : ''}`}
                    style={categoryTheme(categories.find((category) => category.id === task.category_id)?.color)}
                >
                    <div className="ts-task-list-heading">
                        <DragHandle
                            kind="task"
                            id={task.id}
                            label={task.title}
                            categoryId={task.category_id}
                            list
                            order={order}
                        />
                        <span className="ts-caption">#{task.id}</span>
                        <h3>{task.title}</h3>
                        <TaskCategoryMenu task={task} categories={categories} base={base} />
                        <TaskActions task={task} base={base} categories={categories} assignees={assignees} />
                    </div>
                    {task.description && <p className="ts-project-description">{task.description}</p>}
                    <TaskDetails task={task} base={base} />
                </li>
            ))}
        </ul>
    );
}
