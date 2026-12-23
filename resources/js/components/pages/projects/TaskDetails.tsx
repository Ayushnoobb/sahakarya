import AssigneeAvatar from './AssigneeAvatar';
import type { Task } from './taskTypes';

export default function TaskDetails({ task, base }: { task: Task; base: string }) {
    return (
        <div className="ts-task-details">
            <div className="ts-task-meta">
                <span className={`ts-priority ts-priority-${task.priority}`}>{task.priority ?? 'medium'}</span>
                {task.due_date && <span>Due {task.due_date}</span>}
                {task.assignee && <AssigneeAvatar name={task.assignee.name} photoUrl={task.assignee.avatar_url} />}
            </div>
            {!!task.images?.length && (
                <div className="ts-task-images">
                    {task.images.map((image, index) => (
                        <a
                            key={image.id}
                            href={`${base}/tasks/${task.id}/images/${image.id}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open picture ${index + 1} for ${task.title}`}
                        >
                            <img
                                loading="lazy"
                                src={`${base}/tasks/${task.id}/images/${image.id}`}
                                alt={`Attachment ${index + 1} for ${task.title}`}
                            />
                        </a>
                    ))}
                </div>
            )}
        </div>
    );
}
