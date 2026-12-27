import type { OrderMove } from './useProjectOrder';

type Point = { x: number; y: number };
export function startDragPreview(source: HTMLElement, kind: OrderMove['kind'], point: Point) {
    const rect = source.getBoundingClientRect();
    const offset = { x: point.x - rect.left, y: point.y - rect.top };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = document.createElement('div');
    overlay.className = 'teamspace ts-drag-overlay';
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
    placeholder.className = `ts-drag-placeholder ${kind === 'category' ? 'ts-column-placeholder' : ''}`;
    placeholder.dataset.dragPlaceholder = 'true';
    placeholder.style.height = `${rect.height}px`;
    placeholder.style.width = `${rect.width}px`;
    placeholder.style.setProperty('--category-color', getComputedStyle(source).getPropertyValue('--category-color'));
    const display = source.style.display;
    source.before(placeholder);
    source.style.display = 'none';
    document.body.classList.add('ts-drag-active');
    const animations = new Set<Animation>();
    function follow(next: Point) {
        overlay.style.transform = `translate3d(${next.x - offset.x}px, ${next.y - offset.y}px, 0)`;
    }
    follow(point);
    function place(move: OrderMove) {
        const parent =
            kind === 'category'
                ? source.closest('.ts-task-board')
                : (source.closest('[data-task-list]') ??
                  document.querySelector(`[data-category-column="${move.category_id ?? ''}"]`));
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
                ? parent.querySelector('.ts-add-category-column')
                : parent.querySelector('.ts-task-column-empty, .sk-column-add');
        const anchor = before ?? end;
        if (placeholder.parentElement === parent && placeholder.nextElementSibling === anchor) return;
        animations.forEach((animation) => animation.finish());
        animations.clear();
        const elements = Array.from(
            document.querySelectorAll<HTMLElement>(
                kind === 'category' ? '[data-category-column], .ts-add-category-column' : '[data-task-id]',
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
        document.body.classList.remove('ts-drag-active');
    }
    return { follow, place, dispose };
}
