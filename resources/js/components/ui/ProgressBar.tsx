export default function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
    const percent = total ? Math.round((value / total) * 100) : 0;
    return (
        <div
            className="sk-progress"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
        >
            <span style={{ width: `${percent}%` }} />
        </div>
    );
}
