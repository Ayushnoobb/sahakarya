import { ColumnChart } from '@/components/pages/hr/Charts';
import KpiCard from '@/components/ui/KpiCard';
import { formatCalendarDate, formatPayMonth, useCalendar } from '@/lib/calendar';
import { button, eyebrow, pageHeading } from '@/lib/ui';
import { Link } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    ClockCountdown,
    HourglassMedium,
    ListBullets,
    Scales,
} from '@phosphor-icons/react';
import MonthSwitcher from './MonthSwitcher';
import { money, type Kind, type Status, type Transaction, type TransactionOverviewProps } from './types';

const figure =
    "m-0 min-w-0 rounded-[20px] border border-line bg-surface px-[22px] py-5 [--viz-series:#257de0] [:root[data-theme='dark']_&]:[--viz-series:#338ced]";

function sum(entries: Transaction[], kind: Kind, status?: Status) {
    return entries
        .filter((entry) => entry.kind === kind && (!status || entry.status === status))
        .reduce((total, entry) => total + entry.amount, 0);
}

/** Horizontal bars, largest first, each labelled with its own amount so nothing depends on colour. */
function CategoryBars({
    title,
    hint,
    entries,
    empty,
}: {
    title: string;
    hint: string;
    entries: Transaction[];
    empty: string;
}) {
    const totals = new Map<string, number>();
    for (const entry of entries) {
        const name = entry.category || 'Uncategorised';
        totals.set(name, (totals.get(name) ?? 0) + entry.amount);
    }
    const rows = [...totals].sort((a, b) => b[1] - a[1]);
    const shown = rows.slice(0, 7);
    const rest = rows.slice(7).reduce((total, row) => total + row[1], 0);
    if (rest > 0) shown.push(['Other', rest]);
    const max = Math.max(...shown.map((row) => row[1]), 1);
    const total = rows.reduce((all, row) => all + row[1], 0);
    return (
        <figure className={figure}>
            <figcaption className="mb-4 grid gap-[3px]">
                <strong className="text-[14.5px] font-[650]">{title}</strong>
                <span className="text-[12.5px] leading-[1.45] text-ink-3">{hint}</span>
            </figcaption>
            {total === 0 ? (
                <p className="rounded-[16px] border border-dashed border-line p-[18px] text-center text-[13px] text-ink-3">
                    {empty}
                </p>
            ) : (
                <ul className="m-0 grid list-none gap-[10px] p-0">
                    {shown.map(([label, value]) => (
                        <li
                            key={label}
                            className="grid grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]"
                            title={`${label}: ${money(value)} of ${money(total)} (${Math.round((value / total) * 100)}%)`}
                        >
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap text-ink-2">{label}</span>
                            <span className="h-[14px]">
                                <b
                                    className="block h-full min-w-[2px] rounded-r-[4px] bg-(--viz-series)"
                                    style={{ width: `${(value / max) * 100}%` }}
                                />
                            </span>
                            <span className="text-right font-semibold text-ink tabular-nums">{money(value)}</span>
                        </li>
                    ))}
                </ul>
            )}
        </figure>
    );
}

export default function OverviewContent({ team, month, entries, trend }: TransactionOverviewProps) {
    const calendar = useCalendar();
    const all = entries ?? [];
    const received = sum(all, 'receivable', 'done');
    const spent = sum(all, 'spent', 'done');
    const monthName = (period: string) => formatPayMonth(period, calendar);
    const columns = (key: 'received' | 'spent') =>
        trend.map((item) => ({
            label: formatCalendarDate(`${item.month}-01`, 'AD', { month: 'short' }),
            value: item[key],
            tip: `${monthName(item.month)}: ${money(item[key])}`,
        }));
    return (
        <>
            <div className={pageHeading}>
                <div>
                    <p className={eyebrow}>Expenses</p>
                    <h1>Overview</h1>
                    <p>What came in, what went out and what is still pending in the month you pick.</p>
                </div>
                <Link href={`/teams/${team.id}/transactions?month=${month}`} className={button}>
                    <ListBullets size={16} />
                    {all.length} {all.length === 1 ? 'transaction' : 'transactions'}
                </Link>
            </div>
            <MonthSwitcher teamId={team.id} month={month} page="overview" />
            <section aria-label={`Overview of ${monthName(month)}`}>
                <dl className="mb-4 grid grid-cols-[repeat(5,minmax(0,1fr))] gap-3 max-[1180px]:grid-cols-[repeat(3,minmax(0,1fr))] max-[620px]:grid-cols-[repeat(2,minmax(0,1fr))]">
                    <KpiCard
                        tone="green"
                        icon={ArrowDownLeft}
                        label="Received"
                        value={money(received)}
                        note="Money that came in"
                    />
                    <KpiCard
                        tone="cyan"
                        icon={HourglassMedium}
                        label="To receive"
                        value={money(sum(all, 'receivable', 'pending'))}
                        note="Pending receivables"
                    />
                    <KpiCard
                        tone="red"
                        icon={ArrowUpRight}
                        label="Spent"
                        value={money(spent)}
                        note="Money that went out"
                    />
                    <KpiCard
                        tone="amber"
                        icon={ClockCountdown}
                        label="To pay"
                        value={money(sum(all, 'spent', 'pending'))}
                        note="Pending payments"
                    />
                    <KpiCard
                        tone="purple"
                        icon={Scales}
                        label="Net"
                        value={`${received - spent < 0 ? '−' : ''}${money(Math.abs(received - spent))}`}
                        note="Received minus spent"
                    />
                </dl>
                <div className="mb-6 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4 max-[980px]:grid-cols-[minmax(0,1fr)]">
                    <CategoryBars
                        title="Spending by category"
                        hint={`Paid and pending spending in ${monthName(month)}.`}
                        entries={all.filter((entry) => entry.kind === 'spent')}
                        empty="No spending recorded this month."
                    />
                    <CategoryBars
                        title="Receivables by category"
                        hint={`Received and pending money in ${monthName(month)}.`}
                        entries={all.filter((entry) => entry.kind === 'receivable')}
                        empty="No receivables recorded this month."
                    />
                    <ColumnChart
                        title="Spent per month"
                        hint="Money paid out over the last six months. Pending payments are left out."
                        columns={columns('spent')}
                        unit=""
                        empty="Nothing was paid in the last six months."
                    />
                    <ColumnChart
                        title="Received per month"
                        hint="Money received over the last six months. Pending receivables are left out."
                        columns={columns('received')}
                        unit=""
                        empty="Nothing was received in the last six months."
                    />
                </div>
            </section>
        </>
    );
}
