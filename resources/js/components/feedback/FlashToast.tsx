import { router } from '@inertiajs/react';
import { CheckCircle, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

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
        <div className="teamspace ts-toast-region" aria-live="polite" aria-atomic="true">
            {toast && (
                <div
                    className="ts-toast"
                    onMouseEnter={() => setPaused(true)}
                    onMouseLeave={() => setPaused(false)}
                    onFocus={() => setPaused(true)}
                    onBlur={() => setPaused(false)}
                >
                    <CheckCircle size={23} weight="fill" className="ts-toast-icon" />
                    <p>{toast.message}</p>
                    <button
                        type="button"
                        className="ts-icon-button"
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
