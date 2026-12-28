import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

const tones = {
    green: 'bg-green-tint [--kpi:var(--green-ink)]',
    amber: 'bg-warn-tint [--kpi:var(--warn-ink)]',
    red: 'bg-danger-tint [--kpi:var(--danger-ink)]',
    cyan: 'bg-cyan-tint [--kpi:var(--cyan-ink)]',
    purple: 'bg-purple-tint [--kpi:var(--purple-ink)]',
    orange: 'bg-orange-tint [--kpi:var(--orange-ink)]',
} as const;

export type KpiTone = keyof typeof tones;

/** A headline number on a tinted card. The colour groups cards; the label and the number carry the meaning. */
export default function KpiCard({
    label,
    value,
    note,
    tone,
    icon: Glyph,
}: {
    label: string;
    value: string;
    note?: string;
    tone: KpiTone;
    icon: Icon;
}) {
    return (
        <div
            className={cn(
                'relative min-w-0 overflow-hidden rounded-[18px] border border-[color-mix(in_srgb,var(--kpi)_22%,transparent)] px-[18px] py-[14px]',
                tones[tone],
            )}
        >
            <span
                className="absolute top-[14px] right-[14px] grid size-[34px] place-items-center rounded-[11px] bg-[color-mix(in_srgb,var(--kpi)_16%,transparent)] text-(--kpi)"
                aria-hidden="true"
            >
                <Glyph size={18} weight="duotone" />
            </span>
            <dt className="truncate pr-11 text-[12px] font-[650] text-(--kpi)">{label}</dt>
            <dd className="mt-1 truncate text-[23px] font-[700] tracking-[-0.4px] text-ink tabular-nums">{value}</dd>
            {note && <dd className="mt-[2px] truncate text-[11.5px] text-ink-3">{note}</dd>}
        </div>
    );
}
