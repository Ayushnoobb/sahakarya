import { Menu } from '@base-ui/react/menu';
import { Form } from '@inertiajs/react';
import { DotsThreeVertical, PencilSimple, Trash } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import FormModal from '@/components/ui/FormModal';
import TaskForm from './TaskForm';
import type { Category, ProjectTasksProps, Task } from './taskTypes';

export default function TaskActions({
    task,
    base,
    categories,
    assignees,
}: {
    task: Task;
    base: string;
    categories: Category[];
    assignees: ProjectTasksProps['assignees'];
}) {
    const [action, setAction] = useState<'edit' | 'delete' | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const path = `${base}/tasks/${task.id}`;
    function close() {
        setAction(null);
        trigger.current?.focus();
    }
    return (
        <>
            <Menu.Root>
                <Menu.Trigger ref={trigger} className="ts-icon-button" aria-label={`Options for task ${task.title}`}>
                    <DotsThreeVertical size={18} />
                </Menu.Trigger>
                <Menu.Portal>
                    <Menu.Positioner align="end" sideOffset={6} className="ts-profile-positioner">
                        <Menu.Popup className="teamspace ts-profile-popup">
                            <Menu.Item className="ts-profile-menu-item" onClick={() => setAction('edit')}>
                                <PencilSimple size={17} />
                                Edit task
                            </Menu.Item>
                            <Menu.Item
                                className="ts-profile-menu-item ts-delete-option"
                                onClick={() => setAction('delete')}
                            >
                                <Trash size={17} />
                                Delete task
                            </Menu.Item>
                        </Menu.Popup>
                    </Menu.Positioner>
                </Menu.Portal>
            </Menu.Root>
            {action === 'edit' && (
                <TaskForm
                    action={path}
                    task={task}
                    categories={categories}
                    assignees={assignees}
                    initialCategory={task.category_id}
                    onClose={close}
                />
            )}
            {action === 'delete' && (
                <FormModal
                    id={`delete-task-${task.id}`}
                    title="Delete task"
                    description={`Permanently delete “${task.title}” and its attachments?`}
                    onClose={close}
                >
                    <Form action={path} method="delete" onSuccess={close} className="ts-project-form">
                        {({ processing, errors }) => (
                            <>
                                {Object.entries(errors).map(([field, error]) => (
                                    <p key={field} className="ts-error" role="alert">
                                        {error}
                                    </p>
                                ))}
                                <div className="ts-project-form-actions">
                                    <button type="button" className="ts-button" onClick={close} disabled={processing}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="ts-button ts-danger" disabled={processing}>
                                        {processing ? 'Deleting…' : 'Delete task'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </FormModal>
            )}
        </>
    );
}
