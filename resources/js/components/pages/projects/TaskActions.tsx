import { Menu } from '@base-ui/react/menu';
import { Form, usePage } from '@inertiajs/react';
import { DotsThreeVertical, Eye, PencilSimple, Trash } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonDanger,
    deleteOption,
    errorText,
    iconButton,
    profileMenuItem,
    profilePopup,
    profilePositioner,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import TaskForm from './TaskForm';
import ViewTaskModal from './ViewTaskModal';
import type { TeamPageProps } from '@/types/teams';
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
    const [action, setAction] = useState<'view' | 'edit' | 'delete' | null>(null);
    const { guestTeamIds } = usePage<TeamPageProps>().props;
    const readOnly = (guestTeamIds ?? []).includes(Number(base.split('/')[2]));
    const trigger = useRef<HTMLButtonElement>(null);
    const path = `${base}/tasks/${task.id}`;
    function close() {
        setAction(null);
        trigger.current?.focus();
    }
    return (
        <>
            <Menu.Root>
                <Menu.Trigger
                    ref={trigger}
                    className={cn(iconButton, 'text-ink-2')}
                    aria-label={`Options for task ${task.title}`}
                >
                    <DotsThreeVertical size={18} />
                </Menu.Trigger>
                <Menu.Portal>
                    <Menu.Positioner align="end" sideOffset={6} className={profilePositioner}>
                        <Menu.Popup className={cn('teamspace', profilePopup)}>
                            <Menu.Item className={profileMenuItem} onClick={() => setAction('view')}>
                                <Eye size={17} />
                                View task
                            </Menu.Item>
                            {!readOnly && (
                                <>
                                    <Menu.Item className={profileMenuItem} onClick={() => setAction('edit')}>
                                        <PencilSimple size={17} />
                                        Edit task
                                    </Menu.Item>
                                    <Menu.Item
                                        className={cn(profileMenuItem, deleteOption)}
                                        onClick={() => setAction('delete')}
                                    >
                                        <Trash size={17} />
                                        Delete task
                                    </Menu.Item>
                                </>
                            )}
                        </Menu.Popup>
                    </Menu.Positioner>
                </Menu.Portal>
            </Menu.Root>
            {action === 'view' && (
                <ViewTaskModal
                    task={task}
                    base={base}
                    categoryName={
                        categories.find((category) => category.id === task.category_id)?.name ?? 'Uncategorized'
                    }
                    onClose={close}
                />
            )}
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
                    <Form
                        action={path}
                        method="delete"
                        onSuccess={close}
                        className={cn(projectForm, projectFormInModal)}
                    >
                        {({ processing, errors }) => (
                            <>
                                {Object.entries(errors).map(([field, error]) => (
                                    <p key={field} className={errorText} role="alert">
                                        {error}
                                    </p>
                                ))}
                                <div className={cn(projectFormActions, projectFormActionsInModal)}>
                                    <button type="button" className={button} onClick={close} disabled={processing}>
                                        Cancel
                                    </button>
                                    <button type="submit" className={cn(button, buttonDanger)} disabled={processing}>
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
