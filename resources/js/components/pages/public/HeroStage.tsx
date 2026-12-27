import { useEffect, useRef } from 'react';

const chips = [
    { className: 'is-a', label: 'Board', text: '“Design the new hero” → In review' },
    { className: 'is-b', label: 'HR', text: 'Annual leave approved · 3 days' },
    { className: 'is-c', label: 'Chat', text: '#general · Hero draft is up' },
];

// The stage is built from real screenshots set at different depths; the
// pointer tilts the whole scene a few degrees.
export default function HeroStage() {
    const stage = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const element = stage.current;
        if (!element || window.matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return;
        let frame = 0;
        function move(event: PointerEvent) {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const x = event.clientX / window.innerWidth - 0.5;
                const y = event.clientY / window.innerHeight - 0.5;
                element!.style.setProperty('--tilt-y', `${(x * 10).toFixed(2)}deg`);
                element!.style.setProperty('--tilt-x', `${(-y * 8).toFixed(2)}deg`);
            });
        }
        window.addEventListener('pointermove', move, { passive: true });
        return () => {
            window.removeEventListener('pointermove', move);
            cancelAnimationFrame(frame);
        };
    }, []);
    return (
        <div className="pb-stage" ref={stage} aria-hidden="true">
            <div className="pb-scene">
                <div className="pb-layer is-board">
                    <img src="/site/board.jpg" alt="" width={1420} height={760} />
                </div>
                <div className="pb-layer is-overview">
                    <img src="/site/overview.jpg" alt="" width={1420} height={800} />
                </div>
                <div className="pb-layer is-email">
                    <img src="/site/email.jpg" alt="" width={640} height={700} />
                </div>
                {chips.map((chip) => (
                    <div key={chip.className} className={`pb-layer pb-chip ${chip.className}`}>
                        <b>{chip.label}</b>
                        {chip.text}
                    </div>
                ))}
            </div>
        </div>
    );
}
