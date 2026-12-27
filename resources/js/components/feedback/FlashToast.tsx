import { router } from '@inertiajs/react';
import { CheckCircle, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { iconButton } from '@/lib/ui';

export default function FlashToast({ initialMessage }: { initialMessage?: unknown }) {
    const [toast, setToast] = useState<{ message: string } | null>(() =>
        typeof initialMessage === 'string' && initialMessage ? { message: initialMessage } : null,
    );
    const [paused, setPaused] = useState(false);

    useEffect(
        () =>
            router.on('flash', (event) => {
                const message = event.detail.flash.status;
                if (typeof message === 'string' && message) setToast({ message });
            }),
        [],
    );

    useEffect(() => {
        if (!toast || paused) return;
        const timeout = window.setTimeout(() => setToast(null), 6000);
        return () => window.clearTimeout(timeout);
    }, [toast, paused]);

    return (
        <div
            className="teamspace fixed top-auto right-[22px] bottom-[22px] z-[100] w-[min(420px,calc(100vw-32px))] bg-transparent pointer-events-none max-[860px]:right-3 max-[860px]:bottom-3 max-[860px]:left-3 max-[860px]:w-auto"
            aria-live="polite"
            aria-atomic="true"
        >
            {toast && (
                <div
                    className="relative flex items-center gap-3 pt-[13px] pr-3 pb-[15px] pl-4 overflow-hidden border border-line rounded-[14px] bg-surface text-ink shadow-(--shadow-lg) pointer-events-auto animate-[sk-toast_0.35s_var(--ease-out)] after:content-[''] after:absolute after:top-auto after:right-0 after:bottom-0 after:left-0 after:h-[3px] after:bg-[image:var(--brand-gradient)] after:origin-left after:animate-[sk-countdown_6s_linear_forwards] hover:after:[animation-play-state:paused] focus-within:after:[animation-play-state:paused] motion-reduce:after:hidden"
                    onMouseEnter={() => setPaused(true)}
                    onMouseLeave={() => setPaused(false)}
                    onFocus={() => setPaused(true)}
                    onBlur={() => setPaused(false)}
                >
                    <CheckCircle size={23} weight="fill" className="shrink-0 text-green" />
                    <p className="flex-1 text-[13.5px] font-[550] leading-[1.6] [overflow-wrap:anywhere]">
                        {toast.message}
                    </p>
                    <button
                        type="button"
                        className={iconButton}
                        aria-label="Dismiss notification"
                        onClick={() => {
                            setToast(null);
                            setPaused(false);
                        }}
                    >
                        <X size={17} />
                    </button>
                </div>
            )}
        </div>
    );
}
