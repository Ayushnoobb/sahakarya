import { DotsSixVertical } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { startDragPreview } from './dragPreview';
import type { OrderMove, ProjectOrder } from './useProjectOrder';

export default function DragHandle({
    kind,
    id,
    label,
    categoryId = null,
    list = false,
    order,
}: {
    kind: OrderMove['kind'];
    id: number;
    label: string;
    categoryId?: number | null;
    list?: boolean;
    order: ProjectOrder;
}) {
    const cleanup = useRef<(() => void) | null>(null);
    useEffect(() => () => cleanup.current?.(), []);
    return (
        <button
            type="button"
            className="inline-flex shrink-0 touch-none items-center justify-center rounded-[6px] p-1 text-ink-4 select-none hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] hover:text-ink focus-visible:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] focus-visible:text-ink [.is-guest_&]:hidden!"
            disabled={order.busy}
            aria-label={`Reorder ${label}`}
            title="Drag to reorder, or use arrow keys"
            aria-describedby="reorder-help"
            onPointerDown={(event) => {
                if (event.button !== 0 || cleanup.current) return;
                event.preventDefault();
                event.stopPropagation();
                const source = event.currentTarget.closest<HTMLElement>(
                    kind === 'category' ? '[data-category-column]' : '[data-task-id]',
                );
                if (!source) return;
                const origin = { x: event.clientX, y: event.clientY };
                let point = origin;
                let preview: ReturnType<typeof startDragPreview> | null = null;
                let target: OrderMove | null = null;
                let frame = 0;
                let targetKey = '';
                function tick() {
                    if (!preview) return;
                    preview.follow(point);
                    const board = source!.closest('[data-task-board]');
                    if (board) {
                        const bounds = board.getBoundingClientRect();
                        if (point.x > bounds.right - 48) board.scrollLeft += 12;
                        if (point.x < bounds.left + 48) board.scrollLeft -= 12;
                    }
                    if (point.y > innerHeight - 60) window.scrollBy(0, 12);
                    if (point.y < 60) window.scrollBy(0, -12);
                    const hit = document.elementFromPoint(point.x, point.y);
                    if (!hit?.closest('[data-drag-placeholder]')) {
                        const move = order.resolve(kind, id, point.x, point.y);
                        if (move) {
                            target = move;
                            const key = JSON.stringify(move);
                            if (key !== targetKey) {
                                targetKey = key;
                                preview.place(move);
                            }
                        } else {
                            target = null;
                            targetKey = '';
                        }
                    }
                    frame = requestAnimationFrame(tick);
                }
                function move(event: PointerEvent) {
                    point = { x: event.clientX, y: event.clientY };
                    if (!preview && Math.hypot(point.x - origin.x, point.y - origin.y) >= 6) {
                        preview = startDragPreview(source!, kind, origin);
                        tick();
                    }
                }
                function clear() {
                    cancelAnimationFrame(frame);
                    preview?.dispose();
                    window.removeEventListener('pointermove', move);
                    window.removeEventListener('pointerup', drop);
                    window.removeEventListener('pointercancel', clear);
                    window.removeEventListener('keydown', key);
                    window.removeEventListener('blur', clear);
                    cleanup.current = null;
                }
                function drop() {
                    const next = target;
                    clear();
                    if (next) order.save(next);
                }
                function key(event: KeyboardEvent) {
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        clear();
                    }
                }
                cleanup.current = clear;
                window.addEventListener('pointermove', move);
                window.addEventListener('pointerup', drop);
                window.addEventListener('pointercancel', clear);
                window.addEventListener('keydown', key);
                window.addEventListener('blur', clear);
            }}
            onKeyDown={(event) => {
                if (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.key)) {
                    event.preventDefault();
                    order.step(
                        kind,
                        id,
                        event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1,
                        categoryId,
                        list,
                    );
                }
            }}
        >
            <DotsSixVertical size={16} />
        </button>
    );
}
