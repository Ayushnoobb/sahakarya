import Avatar from '@/components/ui/Avatar';
import KpiCard from '@/components/ui/KpiCard';
import { formatCalendarDate, useCalendar } from '@/lib/calendar';
import { button, buttonPrimary, eyebrow, iconButton, pageHeading, search, table, tableWrap } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Buildings,
    CalendarCheck,
    ChartLineUp,
    Coins,
    Stack,
    UsersThree,
    CaretRight,
    Columns,
    ListBullets,
    MagnifyingGlass,
    Paperclip,
    Plus,
    SlidersHorizontal,
    Textbox,
} from '@phosphor-icons/react';
import { Fragment, useMemo, useState, type CSSProperties } from 'react';
import LeadForm from './LeadForm';
import StageSettings from './StageSettings';
import { money, priorityTone, stageColors, type Lead, type LeadStage, type LeadStageProps } from './leadTypes';

const viewButton =
    'flex cursor-pointer items-center gap-[7px] rounded-[8px] px-3 py-[6px] text-[13px] font-[550] text-ink-3 aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-(--shadow-sm)';
const pill = 'inline-flex items-center gap-1 rounded-[6px] px-[7px] py-[2px] text-[11.5px] font-[550] capitalize';

export default function LeadsContent({ team, stage: opened, stages, leads, summary, members, fields }: LeadStageProps) {
    const { auth, guestTeamIds } = usePage<TeamPageProps>().props;
    const readOnly = (guestTeamIds ?? []).includes(team.id);
    const base = `/teams/${team.id}`;
    const [view, setView] = useState<'board' | 'list'>('board');
    const [query, setQuery] = useState('');
    const [mine, setMine] = useState(false);
    const [creating, setCreating] = useState<number | null>(null);
    const [settings, setSettings] = useState(false);
    const [dragging, setDragging] = useState<number | null>(null);
    const [over, setOver] = useState<string | null>(null);
    // A dropped card shows in its new column at once, before the server answers.
    const [moved, setMoved] = useState<Record<number, number>>({});

    const stage = stages.find((item) => item.id === opened.id) ?? stages[0];
    const steps = stage?.steps ?? [];
    const placed = useMemo(
        () => leads.map((lead) => (moved[lead.id] ? { ...lead, lead_step_id: moved[lead.id] } : lead)),
        [leads, moved],
    );
    const counts = useMemo(
        () => new Map(Object.entries(summary ?? {}).map(([step, item]) => [Number(step), item.count])),
        [summary],
    );
    const everything = Object.values(summary ?? {});
    const inStage = (item: LeadStage) =>
        (item.steps ?? []).reduce((total, step) => total + (counts.get(step.id) ?? 0), 0);
    const shown = useMemo(() => {
        const words = query.trim().toLowerCase();
        const here = new Set(steps.map((step) => step.id));
        return placed.filter(
            (lead) =>
                here.has(lead.lead_step_id) &&
                (!mine || lead.owner_id === auth?.id) &&
                (!words ||
                    [
                        lead.name,
                        lead.company,
                        lead.email,
                        lead.phone,
                        lead.source,
                        ...Object.values(lead.fields ?? {}),
                    ].some((text) => text.toLowerCase().includes(words))),
        );
    }, [placed, steps, query, mine, auth?.id]);
    const byStep = useMemo(() => {
        const groups = new Map<number, Lead[]>(steps.map((step) => [step.id, []]));
        for (const lead of shown) groups.get(lead.lead_step_id)?.push(lead);
        return groups;
    }, [shown, steps]);
    const sum = (items: Lead[]) => items.reduce((total, lead) => total + lead.value, 0);
    const stageLeads = placed.filter((lead) => steps.some((step) => step.id === lead.lead_step_id));

    function move(leadId: number, stepId: number) {
        const lead = placed.find((item) => item.id === leadId);
        if (!lead || lead.lead_step_id === stepId) return;
        setMoved((current) => ({ ...current, [leadId]: stepId }));
        router.put(
            `${base}/leads/${leadId}/stage`,
            { lead_step_id: stepId },
            {
                preserveScroll: true,
                preserveState: true,
                onFinish: () =>
                    setMoved((current) => {
                        const { [leadId]: _, ...rest } = current;
                        return rest;
                    }),
            },
        );
    }

    function endDrag() {
        setDragging(null);
        setOver(null);
    }

    return (
        <>
            <div className={pageHeading}>
                <div>
                    <p className={eyebrow}>Leads</p>
                    <h1>{opened.name}</h1>
                    <p>
                        Everyone currently in the {opened.name} stage. Drag a card across the steps, or onto another
                        stage.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-[10px]">
                    {!readOnly && (
                        <>
                            <button type="button" className={button} onClick={() => setSettings(true)}>
                                <SlidersHorizontal size={16} />
                                Stages and steps
                            </button>
                            <Link href={`${base}/lead-fields`} className={button}>
                                <Textbox size={16} />
                                Fields
                            </Link>
                            <button
                                type="button"
                                className={cn(button, buttonPrimary)}
                                onClick={() => setCreating(steps[0]?.id ?? 0)}
                            >
                                <Plus size={17} />
                                New lead
                            </button>
                        </>
                    )}
                </div>
            </div>
            {creating !== null && (
                <LeadForm
                    base={base}
                    stages={stages}
                    members={members}
                    fields={fields}
                    initialStep={creating}
                    onClose={() => setCreating(null)}
                />
            )}
            {settings && (
                <StageSettings base={base} stages={stages} counts={counts} onClose={() => setSettings(false)} />
            )}

            <nav className="mb-5 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Stages">
                {stages.map((item, index) => {
                    const target = `stage-${item.id}`;
                    const active = item.id === stage?.id;
                    return (
                        <Fragment key={item.id}>
                            {index > 0 && <CaretRight size={14} className="shrink-0 text-ink-4" aria-hidden="true" />}
                            <Link
                                href={`${base}/lead-stages/${item.id}`}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex shrink-0 items-center gap-2 rounded-full border border-line-strong bg-surface px-[14px] py-2 text-[13.5px] font-[600] text-ink-2 shadow-(--shadow-sm) transition-[background,border-color,color] duration-150 hover:border-ink-4',
                                    active &&
                                        "border-ink bg-ink text-white hover:border-ink [:root[data-theme='dark']_&]:border-brand [:root[data-theme='dark']_&]:bg-tint [:root[data-theme='dark']_&]:text-brand-ink",
                                    over === target && !active && 'border-brand bg-tint text-brand-ink',
                                )}
                                onDragOver={(event) => {
                                    if (dragging === null || active) return;
                                    event.preventDefault();
                                    setOver(target);
                                }}
                                onDragLeave={() => setOver(null)}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    const first = item.steps?.[0];
                                    if (dragging !== null && first) move(dragging, first.id);
                                    endDrag();
                                }}
                            >
                                {item.name}
                                <span
                                    className={cn(
                                        'rounded-full bg-surface-2 px-[7px] py-px text-[11.5px] font-semibold text-ink-3',
                                        active && 'bg-white/20 text-current',
                                    )}
                                >
                                    {inStage(item)}
                                </span>
                            </Link>
                        </Fragment>
                    );
                })}
                {!readOnly && (
                    <button
                        type="button"
                        className="flex shrink-0 items-center gap-[6px] rounded-full border border-dashed border-line-strong px-[14px] py-2 text-[13.5px] font-[550] text-ink-3 hover:border-ink-4 hover:text-ink"
                        onClick={() => setSettings(true)}
                    >
                        <Plus size={15} />
                        Add stage
                    </button>
                )}
            </nav>

            <dl className="mb-5 grid grid-cols-[repeat(4,minmax(0,1fr))] gap-3 max-[860px]:grid-cols-[repeat(2,minmax(0,1fr))]">
                <KpiCard
                    tone="cyan"
                    icon={UsersThree}
                    label={`In ${stage?.name ?? 'this stage'}`}
                    value={String(stageLeads.length)}
                />
                <KpiCard
                    tone="green"
                    icon={Coins}
                    label={`Value in ${stage?.name ?? 'this stage'}`}
                    value={money(sum(stageLeads))}
                />
                <KpiCard
                    tone="purple"
                    icon={Stack}
                    label="All stages"
                    value={String(everything.reduce((total, item) => total + item.count, 0))}
                />
                <KpiCard
                    tone="orange"
                    icon={ChartLineUp}
                    label="Total value"
                    value={money(everything.reduce((total, item) => total + item.value, 0))}
                />
            </dl>

            <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="flex gap-[2px] rounded-[11px] bg-surface-3 p-[3px]" role="group" aria-label="Lead view">
                    <button
                        type="button"
                        className={viewButton}
                        aria-pressed={view === 'board'}
                        onClick={() => setView('board')}
                    >
                        <Columns size={17} />
                        Board
                    </button>
                    <button
                        type="button"
                        className={viewButton}
                        aria-pressed={view === 'list'}
                        onClick={() => setView('list')}
                    >
                        <ListBullets size={17} />
                        List
                    </button>
                </div>
                <button
                    type="button"
                    className={cn(button, 'aria-pressed:border-brand aria-pressed:bg-tint aria-pressed:text-brand-ink')}
                    aria-pressed={mine}
                    onClick={() => setMine(!mine)}
                >
                    My leads
                </button>
                <span className="text-[12.5px] text-ink-3">
                    {shown.length} {shown.length === 1 ? 'lead' : 'leads'}
                </span>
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
                        placeholder="Search leads…"
                        aria-label="Search leads"
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
            </div>

            {view === 'board' ? (
                <div className="-mx-1 flex items-start gap-3 overflow-x-auto px-1 pb-4">
                    {steps.map((step) => {
                        const items = byStep.get(step.id) ?? [];
                        const target = `step-${step.id}`;
                        return (
                            <section
                                key={step.id}
                                aria-label={`${step.name}, ${items.length} leads`}
                                style={{ '--stage': step.color } as CSSProperties}
                                className={cn(
                                    'flex w-[292px] shrink-0 flex-col rounded-[20px] border border-transparent bg-[color-mix(in_srgb,var(--stage)_11%,var(--surface-2))] p-[10px] transition-[border-color,background] duration-150',
                                    over === target &&
                                        dragging !== null &&
                                        'border-(--stage) bg-[color-mix(in_srgb,var(--stage)_20%,var(--surface-2))]',
                                )}
                                onDragOver={(event) => {
                                    if (dragging === null) return;
                                    event.preventDefault();
                                    setOver(target);
                                }}
                                onDragLeave={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(null);
                                }}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    if (dragging !== null) move(dragging, step.id);
                                    endDrag();
                                }}
                            >
                                <header className="flex items-center gap-2 px-[6px] pt-1 pb-[10px]">
                                    <span className="size-[9px] shrink-0 rounded-full bg-(--stage)" />
                                    <h2 className="min-w-0 truncate text-[13.5px] font-[650] text-ink">{step.name}</h2>
                                    <span className="rounded-full bg-surface px-[7px] py-px text-[11.5px] font-semibold text-ink-3">
                                        {items.length}
                                    </span>
                                    <span className="ml-auto text-[12px] font-[550] text-ink-3">
                                        {money(sum(items))}
                                    </span>
                                    {!readOnly && (
                                        <button
                                            type="button"
                                            className={cn(iconButton, 'text-ink-2')}
                                            aria-label={`Add a lead to ${step.name}`}
                                            onClick={() => setCreating(step.id)}
                                        >
                                            <Plus size={16} />
                                        </button>
                                    )}
                                </header>
                                <div className="flex min-h-[64px] flex-col gap-2">
                                    {items.map((lead) => (
                                        <LeadCard
                                            key={lead.id}
                                            lead={lead}
                                            href={`${base}/leads/${lead.id}`}
                                            draggable={!readOnly}
                                            faded={dragging === lead.id}
                                            onDragStart={() => setDragging(lead.id)}
                                            onDragEnd={endDrag}
                                        />
                                    ))}
                                    {items.length === 0 && (
                                        <p className="rounded-[14px] border border-dashed border-[color-mix(in_srgb,var(--stage)_35%,transparent)] px-3 py-5 text-center text-[12.5px] text-ink-3">
                                            {dragging !== null
                                                ? 'Drop here'
                                                : readOnly
                                                  ? 'No leads here'
                                                  : 'No leads here yet. Use + to add one.'}
                                        </p>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                    {!readOnly && stage && (
                        <AddStep action={`${base}/lead-stages/${stage.id}/steps`} count={steps.length} />
                    )}
                </div>
            ) : (
                <div className={tableWrap}>
                    <table
                        className={cn(
                            table,
                            'max-[760px]:min-w-[820px] [&_:is(td,th)]:whitespace-nowrap [&_th:first-child]:w-auto',
                        )}
                    >
                        <thead>
                            <tr>
                                <th>Lead</th>
                                <th>Step</th>
                                <th className="text-right">Value</th>
                                <th>Priority</th>
                                <th>Owner</th>
                                <th>Next follow-up</th>
                                <th>Documents</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((lead) => (
                                <LeadRow
                                    key={lead.id}
                                    lead={lead}
                                    stages={stages}
                                    href={`${base}/leads/${lead.id}`}
                                    readOnly={readOnly}
                                    onMove={(stepId) => move(lead.id, stepId)}
                                />
                            ))}
                            {shown.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="py-8! text-center text-ink-3">
                                        No leads in {stage?.name ?? 'this stage'}.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
}

function AddStep({ action, count }: { action: string; count: number }) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState('');
    if (!open)
        return (
            <button
                type="button"
                className="flex h-[52px] w-[200px] shrink-0 items-center justify-center gap-[6px] rounded-[20px] border border-dashed border-line-strong text-[13.5px] font-[550] text-ink-3 hover:border-ink-4 hover:text-ink"
                onClick={() => setOpen(true)}
            >
                <Plus size={16} />
                Add step
            </button>
        );
    return (
        <form
            className="flex w-[260px] shrink-0 flex-col gap-2 rounded-[20px] border border-line bg-surface-2 p-3"
            onSubmit={(event) => {
                event.preventDefault();
                const name = (event.currentTarget.elements.namedItem('name') as HTMLInputElement).value;
                router.post(
                    action,
                    { name, color: stageColors[count % stageColors.length] },
                    {
                        preserveScroll: true,
                        preserveState: true,
                        onSuccess: () => setOpen(false),
                        onError: (errors) => setError(Object.values(errors)[0] ?? 'That could not be saved.'),
                    },
                );
            }}
        >
            <input
                autoFocus
                name="name"
                required
                maxLength={120}
                placeholder="Step name"
                aria-label="New step name"
                className="h-[38px] rounded-[10px] border border-line-strong bg-surface px-3 text-[13.5px] text-ink placeholder:text-ink-4 focus-visible:border-brand focus-visible:outline-0"
                onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
            />
            {error && (
                <p className="text-[12px] text-danger-ink" role="alert">
                    {error}
                </p>
            )}
            <div className="flex gap-2">
                <button type="submit" className={cn(button, buttonPrimary, 'min-h-[34px] px-3')}>
                    Add step
                </button>
                <button type="button" className={cn(button, 'min-h-[34px] px-3')} onClick={() => setOpen(false)}>
                    Cancel
                </button>
            </div>
        </form>
    );
}

function FollowUp({ date }: { date: string }) {
    const calendar = useCalendar();
    const today = new Date().toLocaleDateString('en-CA');
    return (
        <span
            className={cn(
                pill,
                'normal-case',
                date < today
                    ? 'bg-danger-tint text-danger-ink'
                    : date === today
                      ? 'bg-warn-tint text-warn-ink'
                      : 'bg-surface-2 text-ink-3',
            )}
            suppressHydrationWarning
        >
            <CalendarCheck size={13} aria-hidden="true" />
            {date === today ? 'Today' : formatCalendarDate(date, calendar, { month: 'short', day: 'numeric' })}
        </span>
    );
}

function LeadCard({
    lead,
    href,
    draggable,
    faded,
    onDragStart,
    onDragEnd,
}: {
    lead: Lead;
    href: string;
    draggable: boolean;
    faded: boolean;
    onDragStart: () => void;
    onDragEnd: () => void;
}) {
    const documents = lead.documents?.length ?? 0;
    return (
        <Link
            href={href}
            draggable={draggable}
            onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', lead.name);
                onDragStart();
            }}
            onDragEnd={onDragEnd}
            className={cn(
                'block rounded-[14px] border border-line bg-surface p-3 shadow-(--shadow-sm) transition-[border-color,box-shadow,opacity] duration-150 hover:border-line-strong hover:shadow-(--shadow-md)',
                draggable && 'cursor-grab active:cursor-grabbing',
                faded && 'opacity-40',
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <strong className="min-w-0 text-[14px] leading-[1.35] font-[650] text-ink [overflow-wrap:anywhere]">
                    {lead.name}
                </strong>
                {lead.value > 0 && (
                    <span className="shrink-0 text-[13px] font-[650] text-ink">{money(lead.value)}</span>
                )}
            </div>
            {lead.company && (
                <p className="mt-[3px] flex items-center gap-[5px] text-[12.5px] text-ink-3">
                    <Buildings size={13} aria-hidden="true" />
                    <span className="truncate">{lead.company}</span>
                </p>
            )}
            <div className="mt-[10px] flex flex-wrap items-center gap-[6px]">
                <span className={cn(pill, priorityTone[lead.priority])}>{lead.priority}</span>
                {lead.next_follow_up && <FollowUp date={lead.next_follow_up} />}
                {documents > 0 && (
                    <span className={cn(pill, 'bg-surface-2 text-ink-3')}>
                        <Paperclip size={13} aria-hidden="true" />
                        {documents}
                    </span>
                )}
                {lead.owner && (
                    <span className="ml-auto" title={`Owner: ${lead.owner.name}`}>
                        <Avatar name={lead.owner.name} size="sm" />
                    </span>
                )}
            </div>
        </Link>
    );
}

function LeadRow({
    lead,
    stages,
    href,
    readOnly,
    onMove,
}: {
    lead: Lead;
    stages: LeadStage[];
    href: string;
    readOnly: boolean;
    onMove: (stepId: number) => void;
}) {
    const step = stages.flatMap((item) => item.steps ?? []).find((item) => item.id === lead.lead_step_id);
    return (
        <tr>
            <td>
                <Link href={href} className="font-[650] text-ink hover:text-brand-ink">
                    {lead.name}
                </Link>
                {lead.company && <span className="block text-[12.5px] text-ink-3">{lead.company}</span>}
            </td>
            <td>
                <span className="inline-flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: step?.color }} />
                    {readOnly ? (
                        step?.name
                    ) : (
                        <select
                            value={lead.lead_step_id}
                            aria-label={`Stage and step of ${lead.name}`}
                            className="h-8 rounded-[8px] border border-line-strong bg-surface px-2 text-[13px] text-ink"
                            onChange={(event) => onMove(Number(event.target.value))}
                        >
                            {stages.map((item) => (
                                <optgroup key={item.id} label={item.name}>
                                    {(item.steps ?? []).map((option) => (
                                        <option key={option.id} value={option.id}>
                                            {option.name}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                    )}
                </span>
            </td>
            <td className="text-right font-[550]">{lead.value > 0 ? money(lead.value) : '—'}</td>
            <td>
                <span className={cn(pill, priorityTone[lead.priority])}>{lead.priority}</span>
            </td>
            <td>{lead.owner?.name ?? <span className="text-ink-4">No owner</span>}</td>
            <td>
                {lead.next_follow_up ? <FollowUp date={lead.next_follow_up} /> : <span className="text-ink-4">—</span>}
            </td>
            <td className="text-ink-3">{lead.documents?.length || '—'}</td>
        </tr>
    );
}
