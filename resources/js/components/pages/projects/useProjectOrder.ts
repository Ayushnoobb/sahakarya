import { router } from '@inertiajs/react';
import { useState } from 'react';
import type { Category, Task } from './taskTypes';

export type OrderMove = { kind: 'task' | 'category'; id: number; before_id: number | null; category_id: number | null };
export type ProjectOrder = ReturnType<typeof useProjectOrder>;
export default function useProjectOrder(base: string, tasks: Task[], categories: Category[]) {
    const [pending, setPending] = useState<OrderMove | null>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    function save(move: OrderMove) {
        if (busy) return;
        setPending(move);
        setBusy(true);
        setMessage('Saving order…');
        router.put(`${base}/order`, move, {
            preserveScroll: true,
            onSuccess: () => setMessage('Order saved.'),
            onError: () => setMessage('Could not save the order. Please try again.'),
            onFinish: () => {
                setBusy(false);
                setPending(null);
            },
        });
    }
    function resolve(kind: OrderMove['kind'], id: number, x: number, y: number): OrderMove | null {
        const element = document.elementFromPoint(x, y);
        const column = element?.closest<HTMLElement>('[data-category-column]');
        if (kind === 'category') {
            if (!column || !column.dataset.categoryColumn) return null;
            const targetId = Number(column.dataset.categoryColumn);
            if (targetId === id) return null;
            const rect = column.getBoundingClientRect();
            const remaining = categories.filter((category) => category.id !== id);
            const index = remaining.findIndex((category) => category.id === targetId);
            return {
                kind,
                id,
                category_id: null,
                before_id: x < rect.left + rect.width / 2 ? targetId : (remaining[index + 1]?.id ?? null),
            };
        }
        const card = element?.closest<HTMLElement>('[data-task-id]');
        const task = tasks.find((item) => item.id === id);
        if (!task) return null;
        const list = element?.closest('[data-task-list]');
        if (!column && !list) return null;
        const category_id = column ? Number(column.dataset.categoryColumn) || null : task.category_id;
        if (!card) return { kind, id, category_id, before_id: null };
        const targetId = Number(card.dataset.taskId);
        if (targetId === id) return null;
        const rect = card.getBoundingClientRect();
        const remaining = tasks.filter((item) => item.id !== id && (!column || item.category_id === category_id));
        const index = remaining.findIndex((item) => item.id === targetId);
        return {
            kind,
            id,
            category_id,
            before_id: y < rect.top + rect.height / 2 ? targetId : (remaining[index + 1]?.id ?? null),
        };
    }
    function step(kind: OrderMove['kind'], id: number, direction: -1 | 1, categoryId: number | null, list: boolean) {
        const items =
            kind === 'category' ? categories : tasks.filter((task) => list || task.category_id === categoryId);
        const index = items.findIndex((item) => item.id === id);
        if (index < 0 || index + direction < 0 || index + direction >= items.length) return;
        save({
            kind,
            id,
            category_id: categoryId,
            before_id: direction === -1 ? items[index - 1].id : (items[index + 2]?.id ?? null),
        });
    }
    function ordered<T extends { id: number }>(items: T[], kind: OrderMove['kind']): T[] {
        if (!pending || pending.kind !== kind) return items;
        const item = items.find((item) => item.id === pending.id);
        if (!item) return items;
        const result = items.filter((item) => item.id !== pending.id);
        const index =
            pending.before_id === null ? result.length : result.findIndex((item) => item.id === pending.before_id);
        result.splice(
            index < 0 ? result.length : index,
            0,
            kind === 'task' ? { ...item, category_id: pending.category_id } : item,
        );
        return result;
    }
    return {
        busy,
        message,
        save,
        resolve,
        step,
        tasks: ordered(tasks, 'task'),
        categories: ordered(categories, 'category'),
    };
}
