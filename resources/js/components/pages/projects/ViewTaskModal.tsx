import { Dialog } from '@base-ui/react/dialog';
import { X } from '@phosphor-icons/react';
import { iconButton, modalBackdrop, modalHeading } from '@/lib/ui';
import TaskDiscussion from './TaskDiscussion';
import type { Task } from './taskTypes';

export default function ViewTaskModal({
    task,
    base,
    categoryName,
    onClose,
}: {
    task: Task;
    base: string;
    categoryName: string;
    onClose: () => void;
}) {
    const tags = task.tags
        ? task.tags
              .split(',')
              .map((tag) => tag.trim())
              .filter(Boolean)
        : [];
    return (
        <Dialog.Root
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className={modalBackdrop} />
                <Dialog.Popup className="teamspace fixed top-1/2 left-1/2 z-[45] flex max-h-[calc(100dvh-32px)] w-[min(760px,calc(100vw-32px))] flex-col rounded-[20px] border border-line bg-surface p-7 shadow-(--shadow-lg) [transform:translate(-50%,-50%)]">
                    <div className={modalHeading}>
                        <div>
                            <Dialog.Title>{task.title}</Dialog.Title>
                            <Dialog.Description>Task details</Dialog.Description>
                        </div>
                        <Dialog.Close className={iconButton} aria-label="Close task details">
                            <X size={20} />
                        </Dialog.Close>
                    </div>
                    <div className="-mr-3 mt-5 min-h-0 flex-1 overflow-y-auto pr-3">
                        <div>
                            {task.description && <p className="whitespace-pre-wrap text-ink-2">{task.description}</p>}
                            {!!task.images?.length && (
                                <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
                                    {task.images.map((image, index) => (
                                        <a
                                            key={image.id}
                                            className="block overflow-hidden rounded-[12px] border border-line bg-surface-2"
                                            href={`${base}/tasks/${task.id}/images/${image.id}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            aria-label={`Open picture ${index + 1} for ${task.title}`}
                                        >
                                            <img
                                                className="aspect-[4/3] w-full object-cover"
                                                loading="lazy"
                                                src={`${base}/tasks/${task.id}/images/${image.id}`}
                                                alt={`Attachment ${index + 1} for ${task.title}`}
                                            />
                                        </a>
                                    ))}
                                </div>
                            )}
                            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <dt className="text-ink-3">Category</dt>
                                    <dd className="font-medium">{categoryName}</dd>
                                </div>
                                <div>
                                    <dt className="text-ink-3">Status</dt>
                                    <dd className="font-medium">{task.status}</dd>
                                </div>
                                <div>
                                    <dt className="text-ink-3">Priority</dt>
                                    <dd className="font-medium">{task.priority}</dd>
                                </div>
                                <div>
                                    <dt className="text-ink-3">Due date</dt>
                                    <dd className="font-medium">{task.due_date ?? 'No due date'}</dd>
                                </div>
                                <div>
                                    <dt className="text-ink-3">Reported by</dt>
                                    <dd className="font-medium">{task.reported_by || 'Unknown'}</dd>
                                </div>
                                <div>
                                    <dt className="text-ink-3">Assigned to</dt>
                                    <dd className="font-medium">{task.assignee?.name ?? 'Unassigned'}</dd>
                                </div>
                            </dl>
                            {tags.length > 0 && (
                                <div className="mt-4">
                                    <p className="text-sm text-ink-3">Scope</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="rounded-full bg-tint px-3 py-1 text-sm text-brand-ink"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        <TaskDiscussion task={task} base={base} inline />
                    </div>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
