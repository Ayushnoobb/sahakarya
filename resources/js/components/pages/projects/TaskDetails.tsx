import { ChatCircleDots, Flag } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import AssigneeAvatar from './AssigneeAvatar';
import DueBadge from './DueBadge';
import TaskDiscussion from './TaskDiscussion';
import { priority as priorityBadge, priorityLevel } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Task } from './taskTypes';

export default function TaskDetails({ task, base, categoryName }: { task: Task; base: string; categoryName: string }) {
    const priority = task.priority ?? 'medium';
    const tags = task.tags
        ? task.tags
              .split(',')
              .map((tag) => tag.trim())
              .filter(Boolean)
        : [];
    const [discussing, setDiscussing] = useState(false);
    // Notification and search links carry ?task=ID to open that task's discussion.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('task') === String(task.id)) setDiscussing(true);
    }, [task.id]);
    return (
        <div className="mt-[10px]">
            {!!task.images?.length && (
                <div className="mb-3 flex flex-wrap gap-2">
                    {task.images.map((image, index) => (
                        <a
                            className="group/picture"
                            key={image.id}
                            href={`${base}/tasks/${task.id}/images/${image.id}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open picture ${index + 1} for ${task.title}`}
                        >
                            <img
                                className="h-[46px] w-[60px] rounded-[8px] border border-line object-cover transition-[transform] duration-150 ease-[ease] group-hover/picture:[transform:scale(1.05)]"
                                loading="lazy"
                                src={`${base}/tasks/${task.id}/images/${image.id}`}
                                alt={`Attachment ${index + 1} for ${task.title}`}
                            />
                        </a>
                    ))}
                </div>
            )}
            <div className="flex min-h-[26px] flex-wrap items-center gap-[6px] text-[11px] text-ink-3">
                <span className="inline-flex items-center gap-[7px] rounded-full border border-line-strong px-[10px] py-[4px] text-ink-2">
                    <span className="h-[8px] w-[8px] rounded-full bg-[color:var(--category-color)]" />
                    {categoryName}
                </span>
                <span className={cn(priorityBadge, priorityLevel[priority])}>
                    <Flag size={12} weight="fill" aria-hidden="true" />
                    {priority}
                </span>
                {task.due_date && <DueBadge date={task.due_date} done={task.status === 'completed'} />}
                {task.assignee && <AssigneeAvatar name={task.assignee.name} photoUrl={task.assignee.avatar_url} />}
                {tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-tint px-[9px] py-[3px] text-brand-ink">
                        #{tag}
                    </span>
                ))}
                <button
                    type="button"
                    className="inline-flex items-center gap-[5px] rounded-full bg-surface-2 px-[9px] py-[3px] text-ink-2 transition-[background,color] duration-150 ease-[ease] hover:bg-ink hover:text-surface"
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
