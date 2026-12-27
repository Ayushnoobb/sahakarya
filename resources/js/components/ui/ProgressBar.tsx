export default function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
    const percent = total ? Math.round((value / total) * 100) : 0;
    return (
        <div
            className="h-[6px] overflow-hidden rounded-[999px] bg-surface-3"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
        >
            <span
                className="block h-full min-w-0 rounded-[inherit] bg-[image:var(--brand-gradient)] bg-[length:220px_100%] [transition:width_0.6s_var(--ease-out)]"
                style={{ width: `${percent}%` }}
            />
        </div>
    );
}
