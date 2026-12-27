import { router } from '@inertiajs/react';
import { useState } from 'react';
import TaskStatusMenu from './TaskStatusMenu';
import type { Task, TaskStatus } from './taskTypes';

export default function TaskStatusControl({ task, base }: { task: Task; base: string }) {
    const [busy, setBusy] = useState(false);
    function change(status: TaskStatus) {
        if (busy || status === task.status) return;
        setBusy(true);
        router.put(`${base}/tasks/${task.id}`, { status }, { preserveScroll: true, onFinish: () => setBusy(false) });
    }
    return <TaskStatusMenu value={task.status} onChange={change} disabled={busy} label={`Status for ${task.title}`} />;
}
