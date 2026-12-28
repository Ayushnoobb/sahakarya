import type { OrderMove } from './useProjectOrder';

type Point = { x: number; y: number };
const dragging = ['cursor-grabbing!', 'select-none!', '[&_*]:cursor-grabbing!', '[&_*]:select-none!'];
export function startDragPreview(source: HTMLElement, kind: OrderMove['kind'], point: Point) {
    const rect = source.getBoundingClientRect();
    const offset = { x: point.x - rect.left, y: point.y - rect.top };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = document.createElement('div');
    overlay.className =
        'teamspace pointer-events-none fixed top-0 left-0 z-100 max-h-[80vh] rotate-[1.5deg] overflow-hidden rounded-[14px] bg-transparent shadow-(--shadow-lg) will-change-transform [&>*]:opacity-[0.97]';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    const clone = source.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    clone.removeAttribute('id');
    clone.style.width = `${rect.width}px`;
    clone.style.margin = '0';
    clone.style.setProperty('--category-color', getComputedStyle(source).getPropertyValue('--category-color'));
    overlay.append(clone);
    document.body.append(overlay);
    const placeholder = document.createElement(source.tagName === 'LI' ? 'li' : 'div');
    placeholder.className = `list-none rounded-[12px] border-2 border-dashed border-[color-mix(in_srgb,var(--category-color,var(--brand))_60%,var(--surface))] bg-[color-mix(in_srgb,var(--category-color,var(--brand))_10%,var(--surface))] ${kind === 'category' ? 'mb-0 flex-[0_0_auto]' : 'mb-[10px] shrink-0'}`;
    placeholder.dataset.dragPlaceholder = 'true';
    placeholder.style.height = `${rect.height}px`;
    placeholder.style.width = `${rect.width}px`;
    placeholder.style.setProperty('--category-color', getComputedStyle(source).getPropertyValue('--category-color'));
    const display = source.style.display;
    source.before(placeholder);
    source.style.display = 'none';
    document.body.classList.add(...dragging);
    const animations = new Set<Animation>();
    function follow(next: Point) {
        overlay.style.transform = `translate3d(${next.x - offset.x}px, ${next.y - offset.y}px, 0)`;
    }
    follow(point);
    function place(move: OrderMove) {
        const parent = (() => {
            if (kind === 'category') return source.closest('[data-task-board]');
            const sourceColumn = source.closest<HTMLElement>('[data-category-column]');
            const targetColumn = document.querySelector<HTMLElement>(
                `[data-category-column="${move.category_id ?? ''}"]`,
            );
            if (sourceColumn?.dataset.categoryColumn !== targetColumn?.dataset.categoryColumn) {
                return targetColumn?.querySelector('[data-task-list]');
            }
            return source.closest('[data-task-list]') ?? targetColumn?.querySelector('[data-task-list]');
        })();
        if (!parent) return;
        const before =
            move.before_id === null
                ? null
                : parent.querySelector(
                      kind === 'category'
                          ? `[data-category-column="${move.before_id}"]`
                          : `[data-task-id="${move.before_id}"]`,
                  );
        const end =
            kind === 'category'
                ? parent.querySelector('[data-add-category]')
                : parent.querySelector('[data-column-end]');
        const anchor = before ?? end;
        if (placeholder.parentElement === parent && placeholder.nextElementSibling === anchor) return;
        animations.forEach((animation) => animation.finish());
        animations.clear();
        const elements = Array.from(
            document.querySelectorAll<HTMLElement>(
                kind === 'category' ? '[data-category-column], [data-add-category]' : '[data-task-id]',
            ),
        ).filter((element) => element !== source);
        const previous = new Map(elements.map((element) => [element, element.getBoundingClientRect()]));
        parent.insertBefore(placeholder, anchor);
        if (!reduced)
            elements.forEach((element) => {
                const from = previous.get(element)!;
                const to = element.getBoundingClientRect();
                const x = from.left - to.left,
                    y = from.top - to.top;
                if (!x && !y) return;
                const animation = element.animate(
                    [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }],
                    { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' },
                );
                animations.add(animation);
                animation.onfinish = () => animations.delete(animation);
            });
    }
    function dispose() {
        animations.forEach((animation) => animation.cancel());
        source.style.display = display;
        placeholder.remove();
        overlay.remove();
        document.body.classList.remove(...dragging);
    }
    return { follow, place, dispose };
}
