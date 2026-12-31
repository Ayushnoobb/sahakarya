import { NepalDateInput } from '@/components/pages/hr/NepalDateInput';
import { categoryBadge, categoryTheme } from './categoryTheme';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonPrimary,
    errorText,
    field,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
    statusDot,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { Form, usePage } from '@inertiajs/react';
import { useState } from 'react';
import TaskFieldMenu from './TaskFieldMenu';
import TaskPictureInput from './TaskPictureInput';
import TaskTagsInput from './TaskTagsInput';
import { taskStatuses, type Category, type ProjectTasksProps, type Task } from './taskTypes';

export default function TaskForm({
    action,
    categories,
    assignees,
    initialCategory,
    task,
    onClose,
}: {
    action: string;
    categories: Category[];
    assignees: ProjectTasksProps['assignees'];
    initialCategory: number | null;
    task?: Task;
    onClose: () => void;
}) {
    const { tags = [], reporters } = usePage<{ tags?: string[]; reporters?: string[] }>().props;
    const category = categories.find((item) => item.id === initialCategory);
    const [selectedAssignees, setSelectedAssignees] = useState<string[]>(task?.assignee_ids?.split(',').filter(Boolean) ?? (task?.assignee_id == null ? [] : [String(task.assignee_id)]));
    const [priority, setPriority] = useState(task?.priority ?? 'medium');
    const [status, setStatus] = useState<string>(task?.status ?? 'todo');
    return (
        <FormModal
            id={task ? `edit-task-${task.id}` : 'create-task'}
            wide
            title={task ? 'Edit task' : 'New task'}
            description={task ? `Update “${task.title}”.` : 'Add work to this project.'}
            onClose={onClose}
        >
            <Form
                action={action}
                method={task ? 'put' : 'post'}
                onSuccess={onClose}
                className={cn(projectForm, projectFormInModal)}
                style={categoryTheme(category?.color)}
            >
                {({ processing, errors }) => (
                    <>
                        <label className={field}>
                            <span>Task title</span>
                            <input
                                autoFocus
                                name="title"
                                defaultValue={task?.title}
                                required
                                maxLength={200}
                                placeholder="What needs to be done?"
                                aria-invalid={!!errors.title}
                                aria-describedby={errors.title ? 'task-title-error' : undefined}
                            />
                        </label>

                        {errors.title && (
                            <p id="task-title-error" className={errorText} role="alert">
                                {errors.title}
                            </p>
                        )}
                        <label className={field}>
                            <span>
                                Description <span className="font-normal text-ink-3">(optional)</span>
                            </span>
                            <textarea
                                name="description"
                                defaultValue={task?.description ?? ''}
                                rows={3}
                                maxLength={4000}
                                aria-invalid={!!errors.description}
                            />
                        </label>
                        {errors.description && (
                            <p className={errorText} role="alert">
                                {errors.description}
                            </p>
                        )}
                        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-[14px] max-[480px]:grid-cols-[minmax(0,1fr)]">
                            <TaskTagsInput
                                label="Scope"
                                hint="(optional)"
                                name="tags"
                                defaultValue={task?.tags}
                                suggestions={tags}
                                placeholder="Pick or type a scope"
                                disabled={processing}
                            />
                            <TaskTagsInput
                                label="Reported by"
                                name="reported_by"
                                defaultValue={task ? task.reported_by : undefined}
                                suggestions={reporters ?? assignees.map((member) => member.name)}
                                placeholder={task ? 'Pick or type a name' : 'You, unless you pick others'}
                                disabled={processing}
                            />
                        </div>
                        {!task && <input type="hidden" name="category_id" value={initialCategory ?? ''} />}
                        <p
                            className={cn(
                                'flex w-fit items-center gap-2 rounded-[6px] border px-[10px] py-[7px] text-[13px] font-[550]',
                                categoryBadge,
                            )}
                        >
                            <span className={statusDot} style={{ background: category?.color ?? '#64748B' }} />
                            {category?.name ?? 'Uncategorized'}
                        </p>
                        <div className="grid grid-cols-[1fr_1fr] gap-[14px] max-[480px]:grid-cols-[1fr]">
                            <label className={field}>
                                <span>Assignees</span>
                                    <select name="assignee_ids[]" multiple value={selectedAssignees} onChange={(event) => setSelectedAssignees(Array.from(event.currentTarget.selectedOptions, (option) => option.value))} disabled={processing} className="min-h-[90px]">
                                    {assignees.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                                </select>
                                <small className="text-ink-3">Hold Ctrl/Cmd to select multiple members.</small>
                            </label>
                            <TaskFieldMenu
                                label="Priority"
                                name="priority"
                                value={priority}
                                onChange={setPriority}
                                disabled={processing}
                                options={['low', 'medium', 'high', 'urgent'].map((value) => ({
                                    value,
                                    label: value[0].toUpperCase() + value.slice(1),
                                }))}
                            />
                        </div>
                        {errors.assignee_id && (
                            <p className={errorText} role="alert">
                                {errors.assignee_id}
                            </p>
                        )}
                        {errors.priority && (
                            <p className={errorText} role="alert">
                                {errors.priority}
                            </p>
                        )}
                        {task && (
                            <TaskFieldMenu
                                label="Status"
                                name="status"
                                value={status}
                                onChange={setStatus}
                                disabled={processing}
                                options={[...taskStatuses]}
                            />
                        )}
                        {errors.status && (
                            <p className={errorText} role="alert">
                                {errors.status}
                            </p>
                        )}
                        <NepalDateInput
                            label="Due date (optional)"
                            name="due_date"
                            defaultValue={task?.due_date ?? ''}
                            disabled={processing}
                            invalid={!!errors.due_date}
                        />
                        {errors.due_date && (
                            <p className={errorText} role="alert">
                                {errors.due_date}
                            </p>
                        )}
                        {!task && <TaskPictureInput disabled={processing} />}
                        {Object.entries(errors)
                            .filter(([key]) => key.startsWith('pictures'))
                            .map(([key, message]) => (
                                <p className={errorText} role="alert" key={key}>
                                    {message}
                                </p>
                            ))}
                        {errors.category_id && (
                            <p className={errorText} role="alert">
                                {errors.category_id}
                            </p>
                        )}
                        <div className={cn(projectFormActions, projectFormActionsInModal)}>
                            <button
                                className={cn(
                                    button,
                                    buttonPrimary,
                                    "bg-brand-strong !text-white hover:bg-brand [:root[data-theme='dark']_&]:bg-brand-strong [:root[data-theme='dark']_&]:!text-white",
                                )}
                                type="submit"
                                disabled={processing}
                            >
                                {processing ? (task ? 'Saving…' : 'Creating…') : task ? 'Save changes' : 'Create task'}
                            </button>
                            <button className={button} type="button" onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
