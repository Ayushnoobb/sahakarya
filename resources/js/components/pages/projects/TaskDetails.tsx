import { ChatCircleDots, Flag } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import AssigneeAvatar from './AssigneeAvatar';
import DueBadge from './DueBadge';
import TaskDiscussion from './TaskDiscussion';
import TaskStatusControl from './TaskStatusControl';
import type { Task } from './taskTypes';

export default function TaskDetails({ task, base }: { task: Task; base: string }) {
    const priority = task.priority ?? 'medium';
    const [discussing, setDiscussing] = useState(false);
    // Notification and search links carry ?task=ID to open that task's discussion.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('task') === String(task.id)) setDiscussing(true);
    }, [task.id]);
    return (
        <div className="ts-task-details">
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
            <div className="ts-task-meta">
                <TaskStatusControl task={task} base={base} />
                <span className={`ts-priority ts-priority-${priority}`}>
                    <Flag size={12} weight="fill" aria-hidden="true" />
                    {priority}
                </span>
                {task.due_date && <DueBadge date={task.due_date} done={task.status === 'completed'} />}
                {task.assignee && <AssigneeAvatar name={task.assignee.name} photoUrl={task.assignee.avatar_url} />}
                <button
                    type="button"
                    className="sk-discuss"
                    aria-label={`Open discussion for ${task.title}`}
                    onClick={() => setDiscussing(true)}
                >
                    <ChatCircleDots size={15} aria-hidden="true" />
                    Discuss
                </button>
            </div>
            {discussing && <TaskDiscussion task={task} base={base} onClose={() => setDiscussing(false)} />}
        </div>
    );
}
