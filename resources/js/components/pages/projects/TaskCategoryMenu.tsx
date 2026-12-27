import { router } from '@inertiajs/react';
import { useState } from 'react';
import { errorText } from '@/lib/ui';
import CategoryMenu from './CategoryMenu';
import type { Category, Task } from './taskTypes';

export default function TaskCategoryMenu({
    task,
    categories,
    base,
}: {
    task: Task;
    categories: Category[];
    base: string;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    function move(category_id: number | null) {
        if (busy || category_id === task.category_id) return;
        setBusy(true);
        setError('');
        router.put(
            `${base}/tasks/${task.id}/category`,
            { category_id },
            {
                preserveScroll: true,
                onError: (errors) => setError(errors.category_id ?? 'Could not move task. Try again.'),
                onFinish: () => setBusy(false),
            },
        );
    }
    return (
        <div>
            <CategoryMenu
                categories={categories}
                value={task.category_id}
                onChange={move}
                disabled={busy}
                label={`Category for ${task.title}`}
            />
            {error && (
                <p className={errorText} role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
