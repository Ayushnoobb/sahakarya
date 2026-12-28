import FormModal from '@/components/ui/FormModal';
import { formatCalendarDate, formatPayMonth, useCalendar } from '@/lib/calendar';
import {
    button,
    eyebrow,
    buttonDanger,
    buttonPrimary,
    iconButton,
    pageHeading,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
    search,
    table,
    tableWrap,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import { Form, router, usePage } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    Check,
    ClockCounterClockwise,
    MagnifyingGlass,
    PencilSimple,
    Plus,
    Trash,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import MonthSwitcher from './MonthSwitcher';
import TransactionForm from './TransactionForm';
import {
    kindLabel,
    money,
    statusLabel,
    type Kind,
    type Status,
    type Transaction,
    type TransactionsProps,
} from './types';

const chip =
    "inline-flex h-8 shrink-0 items-center rounded-full border border-line-strong bg-surface px-3 text-[13px] font-[550] text-ink-2 aria-[pressed=false]:hover:border-ink-4 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white [:root[data-theme='dark']_&]:aria-pressed:border-brand [:root[data-theme='dark']_&]:aria-pressed:bg-tint [:root[data-theme='dark']_&]:aria-pressed:text-brand-ink";
const badge = 'inline-flex items-center gap-1 rounded-[6px] px-[7px] py-[2px] text-[11.5px] font-[550]';

export default function TransactionsContent({ team, month, entries, categories, parties }: TransactionsProps) {
    const { guestTeamIds } = usePage<TeamPageProps>().props;
    const readOnly = (guestTeamIds ?? []).includes(team.id);
    const calendar = useCalendar();
    const base = `/teams/${team.id}/transactions`;
    const all = entries ?? [];
    const [kind, setKind] = useState<Kind | 'all'>('all');
    const [status, setStatus] = useState<Status | 'all'>('all');
    const [query, setQuery] = useState('');
    const [creating, setCreating] = useState<Kind | null>(null);
    const [editing, setEditing] = useState<Transaction | null>(null);
    const [deleting, setDeleting] = useState<Transaction | null>(null);

    const shown = useMemo(() => {
        const words = query.trim().toLowerCase();
        return all.filter(
            (entry) =>
                (kind === 'all' || entry.kind === kind) &&
                (status === 'all' || entry.status === status) &&
                (!words ||
                    [entry.title, entry.party, entry.category].some((text) => text.toLowerCase().includes(words))),
        );
    }, [all, kind, status, query]);

    const today = new Date().toLocaleDateString('en-CA');
    const initialDate = today.startsWith(month) ? today : `${month}-01`;
    const monthName = (period: string) => formatPayMonth(period, calendar);

    return (
        <>
            <div className={pageHeading}>
                <div>
                    <p className={eyebrow}>Expenses</p>
                    <h1>Transactions</h1>
                    <p>Every receivable and every spend recorded for the month, including what is still pending.</p>
                </div>
                {!readOnly && (
                    <div className="flex flex-wrap items-center gap-[10px]">
                        <button type="button" className={button} onClick={() => setCreating('receivable')}>
                            <ArrowDownLeft size={16} />
                            Add receivable
                        </button>
                        <button
                            type="button"
                            className={cn(button, buttonPrimary)}
                            onClick={() => setCreating('spent')}
                        >
                            <Plus size={17} />
                            Add spending
                        </button>
                    </div>
                )}
            </div>

            <MonthSwitcher teamId={team.id} month={month} page="transactions" />

            <div className="mb-3 flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap gap-[6px]" role="group" aria-label="Type">
                    {(['all', 'receivable', 'spent'] as const).map((value) => (
                        <button
                            key={value}
                            type="button"
                            className={chip}
                            aria-pressed={kind === value}
                            onClick={() => setKind(value)}
                        >
                            {value === 'all' ? 'All' : kindLabel[value]}
                        </button>
                    ))}
                </div>
                <span className="mx-1 h-5 w-px bg-line-strong" aria-hidden="true" />
                <div className="flex flex-wrap gap-[6px]" role="group" aria-label="Status">
                    {(['all', 'pending', 'done'] as const).map((value) => (
                        <button
                            key={value}
                            type="button"
                            className={chip}
                            aria-pressed={status === value}
                            onClick={() => setStatus(value)}
                        >
                            {value === 'all' ? 'Any status' : value === 'pending' ? 'Pending' : 'Settled'}
                        </button>
                    ))}
                </div>
                <label
                    className={cn(
                        search,
                        'ml-auto w-60 max-w-full max-[860px]:ml-0 max-[860px]:w-full max-[860px]:max-w-none',
                    )}
                >
                    <MagnifyingGlass size={16} aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        placeholder="Search entries…"
                        aria-label="Search entries"
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
            </div>

            <div className={tableWrap}>
                <table
                    className={cn(
                        table,
                        'max-[760px]:min-w-[820px] [&_:is(td,th)]:whitespace-nowrap [&_th:first-child]:w-auto',
                    )}
                >
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th className="w-full">Entry</th>
                            <th>Category</th>
                            <th>Type</th>
                            <th>Status</th>
                            <th className="text-right">Amount</th>
                            {!readOnly && <th className="text-right">Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((entry) => (
                            <tr key={entry.id}>
                                <td className="text-ink-3" suppressHydrationWarning>
                                    {formatCalendarDate(entry.entry_date, calendar, { month: 'short', day: 'numeric' })}
                                </td>
                                <td>
                                    <strong className="font-[650] text-ink">{entry.title}</strong>
                                    {(entry.party || entry.due_date) && (
                                        <span className="block text-[12.5px] text-ink-3" suppressHydrationWarning>
                                            {entry.party}
                                            {entry.party && entry.due_date && ' · '}
                                            {entry.due_date &&
                                                `Due ${formatCalendarDate(entry.due_date, calendar, { month: 'short', day: 'numeric' })}`}
                                        </span>
                                    )}
                                </td>
                                <td className="text-ink-2">
                                    {entry.category || <span className="text-ink-4">—</span>}
                                </td>
                                <td>
                                    <span className={cn(badge, 'bg-surface-2 text-ink-2')}>
                                        {entry.kind === 'receivable' ? (
                                            <ArrowDownLeft size={13} />
                                        ) : (
                                            <ArrowUpRight size={13} />
                                        )}
                                        {kindLabel[entry.kind]}
                                    </span>
                                </td>
                                <td>
                                    <span
                                        className={cn(
                                            badge,
                                            entry.status === 'pending'
                                                ? 'bg-warn-tint text-warn-ink'
                                                : 'bg-green-tint text-green-ink',
                                        )}
                                    >
                                        {entry.status === 'pending' ? (
                                            <ClockCounterClockwise size={13} />
                                        ) : (
                                            <Check size={13} weight="bold" />
                                        )}
                                        {statusLabel(entry.kind, entry.status)}
                                    </span>
                                </td>
                                <td className="text-right font-[650] text-ink tabular-nums">
                                    {entry.kind === 'receivable' ? '+' : '−'}
                                    {money(entry.amount)}
                                </td>
                                {!readOnly && (
                                    <td>
                                        <span className="flex items-center justify-end gap-1">
                                            <button
                                                type="button"
                                                className={cn(button, 'min-h-[30px] px-3 py-[4px] text-[12px]')}
                                                onClick={() =>
                                                    router.put(
                                                        `${base}/${entry.id}/status`,
                                                        { status: entry.status === 'pending' ? 'done' : 'pending' },
                                                        { preserveScroll: true, preserveState: true },
                                                    )
                                                }
                                            >
                                                {entry.status === 'pending'
                                                    ? `Mark ${statusLabel(entry.kind, 'done').toLowerCase()}`
                                                    : 'Mark pending'}
                                            </button>
                                            <button
                                                type="button"
                                                className={iconButton}
                                                aria-label={`Edit ${entry.title}`}
                                                onClick={() => setEditing(entry)}
                                            >
                                                <PencilSimple size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className={cn(iconButton, 'hover:text-danger-ink')}
                                                aria-label={`Delete ${entry.title}`}
                                                onClick={() => setDeleting(entry)}
                                            >
                                                <Trash size={16} />
                                            </button>
                                        </span>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {shown.length === 0 && (
                            <tr>
                                <td colSpan={readOnly ? 6 : 7} className="py-8! text-center text-ink-3">
                                    {all.length === 0
                                        ? `Nothing recorded for ${monthName(month)} yet.`
                                        : 'No entries match these filters.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {(creating || editing) && (
                <TransactionForm
                    key={editing?.id ?? creating}
                    base={base}
                    entry={editing ?? undefined}
                    initialKind={creating ?? 'spent'}
                    initialDate={initialDate}
                    categories={categories ?? []}
                    parties={parties ?? []}
                    onClose={() => {
                        setCreating(null);
                        setEditing(null);
                    }}
                />
            )}
            {deleting && (
                <FormModal
                    id={`delete-entry-${deleting.id}`}
                    title="Delete entry"
                    description={`Permanently delete “${deleting.title}” (${money(deleting.amount)})?`}
                    onClose={() => setDeleting(null)}
                >
                    <Form
                        action={`${base}/${deleting.id}`}
                        method="delete"
                        options={{ preserveScroll: true }}
                        onSuccess={() => setDeleting(null)}
                        className={cn(projectForm, projectFormInModal)}
                    >
                        {({ processing }) => (
                            <div className={cn(projectFormActions, projectFormActionsInModal)}>
                                <button
                                    type="button"
                                    className={button}
                                    onClick={() => setDeleting(null)}
                                    disabled={processing}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className={cn(button, buttonDanger)} disabled={processing}>
                                    {processing ? 'Deleting…' : 'Delete entry'}
                                </button>
                            </div>
                        )}
                    </Form>
                </FormModal>
            )}
        </>
    );
}
