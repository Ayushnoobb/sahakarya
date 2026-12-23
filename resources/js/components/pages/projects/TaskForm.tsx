import { categoryTheme } from './categoryTheme';
import FormModal from '@/components/ui/FormModal';
import { Form } from '@inertiajs/react';
import { useState } from 'react';
import TaskFieldMenu from './TaskFieldMenu';
import TaskPictureInput from './TaskPictureInput';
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
    const category = categories.find((item) => item.id === initialCategory);
    const [assignee, setAssignee] = useState(task?.assignee_id == null ? '' : String(task.assignee_id));
    const [priority, setPriority] = useState(task?.priority ?? 'medium');
    const [status, setStatus] = useState<string>(task?.status ?? 'todo');
    return (
        <FormModal
            id={task ? `edit-task-${task.id}` : 'create-task'}
            title={task ? 'Edit task' : 'New task'}
            description={task ? `Update “${task.title}”.` : 'Add work to this project.'}
            onClose={onClose}
        >
            <Form
                action={action}
                method={task ? 'put' : 'post'}
                onSuccess={onClose}
                className="ts-project-form ts-category-task-form"
                style={categoryTheme(category?.color)}
            >
                {({ processing, errors }) => (
                    <>
                        <label className="ts-field">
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
                            <p id="task-title-error" className="ts-error" role="alert">
                                {errors.title}
                            </p>
                        )}
                        <label className="ts-field">
                            <span>
                                Description <span className="ts-optional">(optional)</span>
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
                            <p className="ts-error" role="alert">
                                {errors.description}
                            </p>
                        )}
                        {!task && <input type="hidden" name="category_id" value={initialCategory ?? ''} />}
                        <p className="ts-task-category-label">
                            <span className="ts-status-dot" style={{ background: category?.color ?? '#64748B' }} />
                            {category?.name ?? 'Uncategorized'}
                        </p>
                        <div className="ts-task-form-grid">
                            <TaskFieldMenu
                                label="Assignee"
                                name="assignee_id"
                                value={assignee}
                                onChange={setAssignee}
                                disabled={processing}
                                options={[
                                    { value: '', label: 'Unassigned' },
                                    ...assignees.map((member) => ({ value: String(member.id), label: member.name })),
                                ]}
                            />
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
                            <p className="ts-error" role="alert">
                                {errors.assignee_id}
                            </p>
                        )}
                        {errors.priority && (
                            <p className="ts-error" role="alert">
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
                            <p className="ts-error" role="alert">
                                {errors.status}
                            </p>
                        )}
                        <label className="ts-field">
                            <span>
                                Due date <span className="ts-optional">(optional)</span>
                            </span>
                            <input
                                type="date"
                                name="due_date"
                                defaultValue={task?.due_date ?? ''}
                                disabled={processing}
                                aria-invalid={!!errors.due_date}
                            />
                        </label>
                        {errors.due_date && (
                            <p className="ts-error" role="alert">
                                {errors.due_date}
                            </p>
                        )}
                        {!task && <TaskPictureInput disabled={processing} />}
                        {Object.entries(errors)
                            .filter(([key]) => key.startsWith('pictures'))
                            .map(([key, message]) => (
                                <p className="ts-error" role="alert" key={key}>
                                    {message}
                                </p>
                            ))}
                        {errors.category_id && (
                            <p className="ts-error" role="alert">
                                {errors.category_id}
                            </p>
                        )}
                        <div className="ts-project-form-actions">
                            <button className="ts-button ts-primary" type="submit" disabled={processing}>
                                {processing ? (task ? 'Saving…' : 'Creating…') : task ? 'Save changes' : 'Create task'}
                            </button>
                            <button className="ts-button" type="button" onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
