import CalendarMonthInput, { monthOffset } from '@/components/ui/CalendarMonthInput';
import { formatPayMonth, useCalendar } from '@/lib/calendar';
import { iconButton } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { CaretLeft, CaretRight, ChartBar, ListBullets } from '@phosphor-icons/react';

const pages = {
    overview: { path: 'transaction-overview', label: 'Overview', icon: ChartBar },
    transactions: { path: 'transactions', label: 'Transactions', icon: ListBullets },
} as const;
const arrow = cn(iconButton, 'size-9 border border-line-strong bg-surface');
const tab =
    'flex items-center gap-[7px] rounded-[8px] px-3 py-[6px] text-[13px] font-[550] text-ink-3 aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-(--shadow-sm)';

/** Moves between the two expense pages and between months, keeping the month when the page changes. */
export default function MonthSwitcher({
    teamId,
    month,
    page,
}: {
    teamId: number;
    month: string;
    page: keyof typeof pages;
}) {
    const calendar = useCalendar();
    const href = (name: keyof typeof pages, period: string) => `/teams/${teamId}/${pages[name].path}?month=${period}`;
    return (
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            <nav className="flex gap-[2px] rounded-[11px] bg-surface-3 p-[3px]" aria-label="Expense pages">
                {(Object.keys(pages) as (keyof typeof pages)[]).map((name) => {
                    const Icon = pages[name].icon;
                    return (
                        <Link
                            key={name}
                            href={href(name, month)}
                            className={tab}
                            aria-current={name === page ? 'page' : undefined}
                        >
                            <Icon size={17} />
                            {pages[name].label}
                        </Link>
                    );
                })}
            </nav>
            <div className="flex flex-wrap items-center gap-2">
                <Link
                    href={href(page, monthOffset(month, -1))}
                    className={arrow}
                    aria-label="Previous month"
                    preserveScroll
                >
                    <CaretLeft size={16} />
                </Link>
                <strong className="min-w-[150px] text-center text-[15px] font-[650]" suppressHydrationWarning>
                    {formatPayMonth(month, calendar)}
                </strong>
                <Link href={href(page, monthOffset(month, 1))} className={arrow} aria-label="Next month" preserveScroll>
                    <CaretRight size={16} />
                </Link>
                <label className="ml-2 flex items-center gap-2 text-[12.5px] text-ink-3 [&_:is(input,select)]:h-9 [&_:is(input,select)]:rounded-[10px] [&_:is(input,select)]:border [&_:is(input,select)]:border-line-strong [&_:is(input,select)]:bg-surface [&_:is(input,select)]:px-3 [&_:is(input,select)]:text-[13px] [&_:is(input,select)]:text-ink">
                    <span className="sr-only">Month</span>
                    <CalendarMonthInput
                        name="month"
                        value={month}
                        onChange={(period) => period && router.get(href(page, period), {}, { preserveScroll: true })}
                    />
                </label>
            </div>
        </div>
    );
}
