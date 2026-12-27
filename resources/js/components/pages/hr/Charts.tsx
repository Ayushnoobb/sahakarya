import type { ReactNode } from 'react';
import { emptyNote, summaryLink } from './HRForm';
import { cn } from '@/lib/utils';

// Chart roles are set once on the figure so light and dark swap in one place.
const chart = [
    'm-0 min-w-0 rounded-[20px] border border-line bg-surface px-[22px] py-5',
    '[--viz-series:#257de0] [--viz-good:#0aac23] [--viz-warning:#fbb315] [--viz-critical:#dc3c3d] [--viz-neutral:#94969d]',
    "[:root[data-theme='dark']_&]:[--viz-series:#338ced] [:root[data-theme='dark']_&]:[--viz-neutral:#646c84]",
].join(' ');
const caption = 'mb-4 grid gap-[3px]';
const captionTitle = 'text-[14.5px] font-[650]';
const captionHint = 'text-[12.5px] leading-[1.45] text-ink-3';
const tooltip =
    'pointer-events-none absolute left-1/2 z-[3] hidden [transform:translateX(-50%)] rounded-[8px] bg-ink px-[10px] py-[6px] text-[12px] font-[550] whitespace-nowrap text-surface group-hover:block group-focus-visible:block';
const shareTone: Record<string, string> = {
    on_time: 'bg-(--viz-good)',
    late: 'bg-(--viz-warning)',
    absent: 'bg-(--viz-critical)',
    leave: 'bg-(--viz-neutral)',
};

export type Column = { label: string; value: number; tip: string; muted?: boolean };

/** Round the top of the axis up to a clean number so the ticks read easily. */
function ceiling(max: number) {
    if (max <= 4) return 4;
    const step = 10 ** Math.floor(Math.log10(max));
    return [1, 2, 4, 5, 10].map((factor) => factor * step).find((top) => top >= max) ?? max;
}

export function ColumnChart({
    title,
    hint,
    columns,
    unit,
    reference,
    empty,
}: {
    title: string;
    hint: string;
    columns: Column[];
    unit: string;
    reference?: { value: number; label: string };
    empty: string;
}) {
    const max = Math.max(...columns.map((column) => column.value), reference?.value ?? 0);
    const top = ceiling(max);
    const ticks = [top, top / 2, 0];
    const every = Math.ceil(columns.length / 6);
    return (
        <figure className={chart}>
            <figcaption className={caption}>
                <strong className={captionTitle}>{title}</strong>
                <span className={captionHint}>{hint}</span>
            </figcaption>
            {columns.every((column) => column.value === 0 && !column.muted) ? (
                <p className={emptyNote}>{empty}</p>
            ) : (
                <>
                    <div
                        className="grid h-[170px] grid-cols-[30px_minmax(0,1fr)] gap-2"
                        role="img"
                        aria-label={`${title}. ${hint}`}
                    >
                        <div
                            className="-my-[7px] flex flex-col justify-between text-right text-[11px] text-ink-3 tabular-nums"
                            aria-hidden
                        >
                            {ticks.map((tick) => (
                                <span key={tick}>{tick}</span>
                            ))}
                        </div>
                        <div className="relative flex items-end gap-[2px]">
                            {ticks.map((tick) => (
                                <i
                                    key={tick}
                                    className="absolute right-0 left-0 h-px bg-line"
                                    style={{ bottom: `${(tick / top) * 100}%` }}
                                    aria-hidden
                                />
                            ))}
                            {reference && (
                                <em
                                    className="pointer-events-none absolute right-0 left-0 z-[1] border-t-[1.5px] border-dashed border-ink-3"
                                    style={{ bottom: `${(reference.value / top) * 100}%` }}
                                >
                                    <span className="absolute right-0 bottom-[3px] bg-surface px-1 text-[11px] text-ink-3 not-italic">
                                        {reference.label}
                                    </span>
                                </em>
                            )}
                            {columns.map((column, index) => (
                                <div
                                    className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)]"
                                    key={column.label + index}
                                    tabIndex={0}
                                >
                                    <b
                                        className={
                                            column.muted
                                                ? 'mb-1 h-2 min-h-0 w-2 max-w-6 rounded-full bg-(--viz-neutral)'
                                                : 'min-h-[2px] w-full max-w-6 rounded-t-[4px] bg-(--viz-series)'
                                        }
                                        style={{ height: column.muted ? undefined : `${(column.value / top) * 100}%` }}
                                    />
                                    <span
                                        role="tooltip"
                                        className={cn(
                                            tooltip,
                                            // Tooltips near either edge stay inside the plot.
                                            '-top-[6px] group-[:nth-child(-n+6)]:left-0 group-[:nth-child(-n+6)]:[transform:none] group-[:nth-last-child(-n+3)]:right-0 group-[:nth-last-child(-n+3)]:left-auto! group-[:nth-last-child(-n+3)]:[transform:none]',
                                        )}
                                    >
                                        {column.tip}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="mt-2 ml-[38px] flex gap-[2px] text-[11px] text-ink-3" aria-hidden>
                        {columns.map((column, index) => (
                            <span
                                key={column.label + index}
                                className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap"
                            >
                                {index % every === 0 ? column.label : ''}
                            </span>
                        ))}
                    </div>
                    <details className="mt-[10px] text-[12.5px] text-ink-3">
                        <summary className={summaryLink}>Show as table</summary>
                        <table className="mt-2 w-full max-w-[360px] border-collapse">
                            <tbody>
                                {columns.map((column, index) => (
                                    <tr key={column.label + index}>
                                        <th scope="row" className="border-t border-line py-1 text-left font-medium">
                                            {column.label}
                                        </th>
                                        <td className="border-t border-line py-1 text-right font-medium text-ink tabular-nums">
                                            {column.muted ? column.tip : `${column.value} ${unit}`}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </details>
                </>
            )}
        </figure>
    );
}

export type Share = { key: string; label: string; count: number; icon: ReactNode };

/** One bar split by outcome. The legend carries the names and counts, so colour is never the only cue. */
export function ShareBar({
    title,
    hint,
    shares,
    empty,
}: {
    title: string;
    hint: string;
    shares: Share[];
    empty: string;
}) {
    const total = shares.reduce((sum, share) => sum + share.count, 0);
    return (
        <figure className={chart}>
            <figcaption className={caption}>
                <strong className={captionTitle}>{title}</strong>
                <span className={captionHint}>{hint}</span>
            </figcaption>
            {total === 0 ? (
                <p className={emptyNote}>{empty}</p>
            ) : (
                <>
                    <div
                        className="flex h-[22px] gap-[2px]"
                        role="img"
                        aria-label={`${title}: ${shares.map((share) => `${share.count} ${share.label}`).join(', ')}`}
                    >
                        {shares
                            .filter((share) => share.count > 0)
                            .map((share) => (
                                <div
                                    key={share.key}
                                    className={cn(
                                        'group relative min-w-[6px] outline-none first:rounded-l-[4px] last:rounded-r-[4px] only:rounded-[4px] hover:brightness-[0.92] focus-visible:brightness-[0.92]',
                                        shareTone[share.key],
                                    )}
                                    style={{ flexGrow: share.count }}
                                    tabIndex={0}
                                >
                                    <span role="tooltip" className={cn(tooltip, 'bottom-[calc(100%+6px)]')}>
                                        {share.label}: {share.count} ({Math.round((share.count / total) * 100)}%)
                                    </span>
                                </div>
                            ))}
                    </div>
                    <ul className="mx-0 mt-[14px] mb-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-[13px] text-ink-2">
                        {shares.map((share) => (
                            <li key={share.key} className="inline-flex items-center gap-[7px]">
                                <i
                                    aria-hidden
                                    className={cn(
                                        'grid h-[18px] w-[18px] place-items-center rounded-[5px] text-white',
                                        shareTone[share.key],
                                        share.key === 'late' && 'text-[#0b0b0b]',
                                    )}
                                >
                                    {share.icon}
                                </i>
                                {share.label}
                                <b className="text-ink tabular-nums">{share.count}</b>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </figure>
    );
}
