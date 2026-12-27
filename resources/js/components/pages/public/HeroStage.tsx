import { useEffect, useRef } from 'react';

const layer =
    'absolute overflow-hidden [box-shadow:var(--lift)] [transform:translateZ(var(--z))] animate-[pb-drop_1.2s_cubic-bezier(0.16,1,0.3,1)_both_var(--delay),pb-float_7s_ease-in-out_infinite_alternate_calc(var(--delay)_+_1.4s)] motion-reduce:animate-none';
const shot = `${layer} rounded-[16px] bg-[#f1f0ec]`;
const image = 'block h-auto w-full';

const chips = [
    {
        className: 'left-[30%] top-[4%] [--z:260px] [--delay:0.95s]',
        label: 'Board',
        text: '“Design the new hero” → In review',
    },
    {
        className: 'left-[-10%] top-[62%] [--z:300px] [--delay:1.1s]',
        label: 'HR',
        text: 'Annual leave approved · 3 days',
    },
    {
        className: 'left-[52%] top-[90%] [--z:240px] [--delay:1.25s]',
        label: 'Chat',
        text: '#general · Hero draft is up',
    },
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
        <div
            className="relative aspect-[1/0.86] self-center min-[981px]:w-[88%] [perspective-origin:40%_40%] [perspective:1700px] [--tilt-x:0deg] [--tilt-y:0deg] max-[980px]:mx-auto max-[980px]:mt-6 max-[980px]:mb-10 max-[980px]:w-[86%] max-[980px]:max-w-[560px]"
            ref={stage}
            aria-hidden="true"
        >
            <div className="absolute inset-0 animate-[pb-arrive_1.5s_cubic-bezier(0.16,1,0.3,1)_both] [transform-style:preserve-3d] [transform:rotateX(calc(16deg_+_var(--tilt-x)))_rotateY(calc(-24deg_+_var(--tilt-y)))_rotateZ(3deg)] [transition:transform_0.6s_cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:animate-none">
                <div className={`${shot} top-[12%] left-[-4%] w-[112%] [--delay:0.25s] [--z:0px]`}>
                    <img className={image} src="/site/board.jpg" alt="" width={1420} height={760} />
                </div>
                <div className={`${shot} top-[46%] left-[34%] w-[68%] [--delay:0.5s] [--z:110px]`}>
                    <img className={image} src="/site/overview.jpg" alt="" width={1420} height={800} />
                </div>
                <div className={`${shot} top-[-4%] left-[-8%] w-[36%] [--delay:0.7s] [--z:190px]`}>
                    <img className={image} src="/site/email.jpg" alt="" width={640} height={700} />
                </div>
                {chips.map((chip) => (
                    <div
                        key={chip.label}
                        className={`${layer} flex items-center gap-2.5 rounded-full bg-[var(--paper)] px-4 py-3 text-[13.5px] font-semibold whitespace-nowrap text-[color:var(--pen)] max-[720px]:px-[11px] max-[720px]:py-2 max-[720px]:text-[11px] ${chip.className}`}
                    >
                        <b className="rounded-full bg-[var(--hot)] px-[9px] py-[3px] font-mono text-[10.5px] font-semibold tracking-[0.06em] text-[color:var(--hot-ink)] uppercase">
                            {chip.label}
                        </b>
                        {chip.text}
                    </div>
                ))}
            </div>
        </div>
    );
}
