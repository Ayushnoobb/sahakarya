import { fileSize } from '@/components/pages/projects/TaskDiscussion';
import Avatar from '@/components/ui/Avatar';
import FormModal from '@/components/ui/FormModal';
import { formatCalendarDate, useCalendar } from '@/lib/calendar';
import { timeAgo } from '@/lib/dates';
import {
    button,
    buttonDanger,
    buttonPrimary,
    caption,
    errorText,
    iconButton,
    panel,
    panelHeading,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import { Form, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    CaretRight,
    Buildings,
    Check,
    DownloadSimple,
    FileText,
    PaperPlaneTilt,
    PencilSimple,
    Trash,
    UploadSimple,
} from '@phosphor-icons/react';
import { Fragment, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import LeadForm from './LeadForm';
import { fieldKey, money, priorityTone, stageOf, type LeadField, type LeadProps } from './leadTypes';

const picture = /\.(png|jpe?g|webp|gif)$/i;

export default function LeadDetail({ team, lead, stages, activities, members, fields }: LeadProps) {
    const { guestTeamIds } = usePage<TeamPageProps>().props;
    const readOnly = (guestTeamIds ?? []).includes(team.id);
    const calendar = useCalendar();
    const base = `/teams/${team.id}`;
    const path = `${base}/leads/${lead.id}`;
    const [action, setAction] = useState<'edit' | 'delete' | null>(null);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const picker = useRef<HTMLInputElement>(null);
    const stage = stageOf(stages, lead.lead_step_id);
    const steps = stage?.steps ?? [];
    const step = steps.find((item) => item.id === lead.lead_step_id);
    const stageIndex = stages.findIndex((item) => item.id === stage?.id);
    const stepIndex = steps.findIndex((item) => item.id === lead.lead_step_id);
    const next = stages[stageIndex + 1];
    const documents = lead.documents ?? [];
    const visit = {
        preserveScroll: true,
        preserveState: true,
        onStart: () => {
            setBusy(true);
            setError('');
        },
        onError: (errors: Record<string, string>) => setError(Object.values(errors)[0] ?? 'That could not be saved.'),
        onFinish: () => setBusy(false),
    };
    const day = (value: string | null) =>
        value ? formatCalendarDate(value, calendar, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

    return (
        <>
            <Link
                href={stage ? `${base}/lead-stages/${stage.id}` : `${base}/leads`}
                className="mb-[14px] inline-flex items-center gap-[6px] text-[13px] font-[550] text-ink-3 hover:text-brand-ink"
            >
                <ArrowLeft size={14} aria-hidden="true" />
                {stage?.name ?? 'Leads'}
            </Link>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                    <Avatar name={lead.name} size="xl" />
                    <div className="min-w-0">
                        <h1 className="text-[26px] leading-[1.2] font-[700] tracking-[-0.5px] [overflow-wrap:anywhere]">
                            {lead.name}
                        </h1>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-3">
                            {lead.company && (
                                <span className="inline-flex items-center gap-[5px]">
                                    <Buildings size={15} aria-hidden="true" />
                                    {lead.company}
                                </span>
                            )}
                            <span
                                className={cn(
                                    'rounded-[6px] px-[7px] py-[2px] text-[11.5px] font-[550] capitalize',
                                    priorityTone[lead.priority],
                                )}
                            >
                                {lead.priority} priority
                            </span>
                            {lead.value > 0 && <strong className="font-[650] text-ink">{money(lead.value)}</strong>}
                        </p>
                    </div>
                </div>
                {!readOnly && (
                    <div className="flex gap-[10px]">
                        <button type="button" className={button} onClick={() => setAction('edit')}>
                            <PencilSimple size={16} />
                            Edit
                        </button>
                        <button
                            type="button"
                            className={cn(button, 'text-danger-ink')}
                            onClick={() => setAction('delete')}
                        >
                            <Trash size={16} />
                            Delete
                        </button>
                    </div>
                )}
            </div>

            <section className="mb-5 rounded-[18px] border border-line bg-surface p-[14px] shadow-(--shadow-sm)">
                <div className="flex flex-wrap items-center gap-2">
                    <nav aria-label="Stage" className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
                        {stages.map((item, index) => {
                            const active = item.id === stage?.id;
                            return (
                                <Fragment key={item.id}>
                                    {index > 0 && (
                                        <CaretRight size={14} className="shrink-0 text-ink-4" aria-hidden="true" />
                                    )}
                                    <button
                                        type="button"
                                        disabled={readOnly || busy}
                                        aria-current={active ? 'step' : undefined}
                                        className={cn(
                                            'flex shrink-0 items-center gap-[7px] rounded-full border border-line-strong px-[13px] py-[7px] text-[13px] font-[600] text-ink-2 enabled:hover:border-ink-4',
                                            index < stageIndex && 'border-transparent bg-green-tint text-green-ink',
                                            active &&
                                                "border-ink bg-ink text-white enabled:hover:border-ink [:root[data-theme='dark']_&]:border-brand [:root[data-theme='dark']_&]:bg-tint [:root[data-theme='dark']_&]:text-brand-ink",
                                        )}
                                        onClick={() =>
                                            !active && router.put(`${path}/stage`, { lead_stage_id: item.id }, visit)
                                        }
                                    >
                                        {index < stageIndex && <Check size={13} weight="bold" />}
                                        {item.name}
                                    </button>
                                </Fragment>
                            );
                        })}
                    </nav>
                    {!readOnly && next && (
                        <button
                            type="button"
                            className={cn(button, buttonPrimary)}
                            disabled={busy}
                            onClick={() => router.put(`${path}/stage`, { lead_stage_id: next.id }, visit)}
                        >
                            Move to {next.name}
                            <ArrowRight size={16} />
                        </button>
                    )}
                </div>
                <h2 className="mt-4 mb-2 text-[11px] font-semibold tracking-[0.06em] text-ink-3 uppercase">
                    Steps in {stage?.name}
                </h2>
                <div className="flex gap-[6px] overflow-x-auto" role="group" aria-label={`Step in ${stage?.name}`}>
                    {steps.map((item, index) => {
                        const active = item.id === lead.lead_step_id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                disabled={readOnly || busy}
                                aria-pressed={active}
                                style={{ '--stage': item.color } as CSSProperties}
                                className={cn(
                                    'flex min-w-[120px] flex-1 items-center gap-[8px] rounded-[12px] px-3 py-[10px] text-left text-[13px] font-[650] whitespace-nowrap text-ink transition-[background] duration-150 enabled:hover:bg-surface-2',
                                    active &&
                                        'bg-[color-mix(in_srgb,var(--stage)_16%,var(--surface))] enabled:hover:bg-[color-mix(in_srgb,var(--stage)_16%,var(--surface))]',
                                )}
                                onClick={() => !active && router.put(`${path}/stage`, { lead_step_id: item.id }, visit)}
                            >
                                <span
                                    className={cn(
                                        'grid size-[16px] shrink-0 place-items-center rounded-full border-2 border-(--stage) text-white',
                                        index <= stepIndex && 'bg-(--stage)',
                                    )}
                                >
                                    {index < stepIndex && <Check size={10} weight="bold" />}
                                </span>
                                {item.name}
                            </button>
                        );
                    })}
                </div>
            </section>
            {error && (
                <p className={cn(errorText, 'mb-4')} role="alert">
                    {error}
                </p>
            )}

            <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1080px]:grid-cols-[minmax(0,1fr)]">
                <div className="flex min-w-0 flex-col gap-5">
                    {fields.length > 0 && (
                        <section className={cn(panel, 'pb-5')}>
                            <div className={panelHeading}>
                                <h2>Information</h2>
                            </div>
                            <dl className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-6 gap-y-4 text-[13.5px] max-[620px]:grid-cols-[minmax(0,1fr)]">
                                {fields.map((item) => (
                                    <div
                                        key={item.id}
                                        className={cn(
                                            'min-w-0',
                                            (item.kind === 'long_text' || item.kind === 'multi_select') &&
                                                'col-span-full',
                                        )}
                                    >
                                        <dt className="mb-[3px] text-[12px] font-semibold text-ink-3">{item.name}</dt>
                                        <dd className="font-[550] text-ink [overflow-wrap:anywhere]">
                                            <FieldValue
                                                field={item}
                                                value={lead.fields?.[fieldKey(item)] ?? ''}
                                                day={day}
                                            />
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    )}
                    <section className={panel}>
                        <div className={panelHeading}>
                            <h2>Documents</h2>
                            {!readOnly && (
                                <button
                                    type="button"
                                    className={button}
                                    disabled={busy}
                                    onClick={() => picker.current?.click()}
                                >
                                    <UploadSimple size={16} />
                                    Add document
                                </button>
                            )}
                            <input
                                ref={picker}
                                type="file"
                                className="sr-only"
                                tabIndex={-1}
                                aria-label="Add a document"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    event.target.value = '';
                                    if (file)
                                        router.post(`${path}/documents`, { file }, { ...visit, forceFormData: true });
                                }}
                            />
                        </div>
                        {documents.length === 0 ? (
                            <p className="pb-3 text-[13.5px] text-ink-3">
                                No documents yet. Add proposals, quotes, contracts or anything else worth keeping with
                                this lead.
                            </p>
                        ) : (
                            <ul className="m-0 flex list-none flex-col p-0 pb-1">
                                {documents.map((document) => (
                                    <li
                                        key={document.id}
                                        className="flex items-center gap-3 border-t border-line py-[10px] first:border-t-0"
                                    >
                                        {picture.test(document.name) ? (
                                            <img
                                                className="h-10 w-12 shrink-0 rounded-[8px] border border-line object-cover"
                                                loading="lazy"
                                                src={`${path}/documents/${document.id}`}
                                                alt=""
                                            />
                                        ) : (
                                            <span className="grid h-10 w-12 shrink-0 place-items-center rounded-[8px] bg-surface-2 text-ink-3">
                                                <FileText size={20} />
                                            </span>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <a
                                                href={`${path}/documents/${document.id}`}
                                                download
                                                className="block truncate text-[14px] font-[600] text-ink hover:text-brand-ink"
                                            >
                                                {document.name}
                                            </a>
                                            <span className={caption} suppressHydrationWarning>
                                                {fileSize(document.size)}
                                                {document.user && ` · ${document.user.name}`} ·{' '}
                                                {timeAgo(document.created_at, calendar)}
                                            </span>
                                        </div>
                                        <a
                                            href={`${path}/documents/${document.id}`}
                                            download
                                            className={iconButton}
                                            aria-label={`Download ${document.name}`}
                                        >
                                            <DownloadSimple size={17} />
                                        </a>
                                        {!readOnly && (
                                            <button
                                                type="button"
                                                className={cn(iconButton, 'hover:text-danger-ink')}
                                                disabled={busy}
                                                aria-label={`Remove ${document.name}`}
                                                onClick={() => {
                                                    if (window.confirm(`Remove “${document.name}”?`))
                                                        router.delete(`${path}/documents/${document.id}`, visit);
                                                }}
                                            >
                                                <Trash size={17} />
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <p className={cn(caption, 'pb-2')}>Documents and images up to 10 MB.</p>
                    </section>

                    <section className={panel}>
                        <div className={panelHeading}>
                            <h2>Timeline</h2>
                        </div>
                        {!readOnly && (
                            <form
                                className="mb-3"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    router.post(
                                        `${path}/notes`,
                                        { body: note },
                                        { ...visit, onSuccess: () => setNote('') },
                                    );
                                }}
                            >
                                <textarea
                                    className="block w-full resize-none rounded-[14px] border border-line bg-surface-2 px-[13px] py-[11px] text-[14px] text-ink placeholder:text-ink-4 focus:border-ink-3 focus:bg-surface"
                                    rows={2}
                                    maxLength={2000}
                                    value={note}
                                    aria-label="Add a note"
                                    placeholder="Log a call, a meeting or anything worth remembering…"
                                    onChange={(event) => setNote(event.target.value)}
                                />
                                <div className="mt-2 flex justify-end">
                                    <button
                                        type="submit"
                                        className={cn(button, buttonPrimary)}
                                        disabled={busy || !note.trim()}
                                    >
                                        <PaperPlaneTilt size={16} />
                                        Add note
                                    </button>
                                </div>
                            </form>
                        )}
                        <ol className="m-0 flex list-none flex-col p-0 pb-2">
                            {activities.map((activity) => (
                                <li key={activity.id} className="flex gap-3 border-t border-line py-3 first:border-t-0">
                                    <Avatar name={activity.user?.name ?? 'Someone'} size="sm" />
                                    <div className="min-w-0 flex-1 text-[13.5px]">
                                        {activity.kind === 'note' ? (
                                            <>
                                                <strong className="font-[650]">
                                                    {activity.user?.name ?? 'Someone'}
                                                </strong>
                                                <p className="mt-1 whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
                                                    {activity.detail}
                                                </p>
                                            </>
                                        ) : (
                                            <p className="text-ink-2 [overflow-wrap:anywhere]">
                                                <strong className="font-[650] text-ink">
                                                    {activity.user?.name ?? 'Someone'}
                                                </strong>{' '}
                                                {activity.detail}
                                            </p>
                                        )}
                                    </div>
                                    <time
                                        className="shrink-0 text-[11.5px] text-ink-4"
                                        dateTime={activity.created_at}
                                        suppressHydrationWarning
                                    >
                                        {timeAgo(activity.created_at, calendar)}
                                    </time>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>

                <aside className={cn(panel, 'pb-5')}>
                    <div className={panelHeading}>
                        <h2>Details</h2>
                    </div>
                    <dl className="flex flex-col gap-[14px] text-[13.5px]">
                        <Detail label="Stage">{stage?.name}</Detail>
                        <Detail label="Step">
                            <span className="inline-flex items-center gap-2">
                                <span className="size-2 rounded-full" style={{ background: step?.color }} />
                                {step?.name}
                            </span>
                        </Detail>
                        <Detail label="Deal value">{lead.value > 0 ? money(lead.value) : '—'}</Detail>
                        <Detail label="Email">
                            {lead.email ? (
                                <a
                                    className="text-brand-ink hover:underline [overflow-wrap:anywhere]"
                                    href={`mailto:${lead.email}`}
                                >
                                    {lead.email}
                                </a>
                            ) : (
                                '—'
                            )}
                        </Detail>
                        <Detail label="Phone">
                            {lead.phone ? (
                                <a className="text-brand-ink hover:underline" href={`tel:${lead.phone}`}>
                                    {lead.phone}
                                </a>
                            ) : (
                                '—'
                            )}
                        </Detail>
                        <Detail label="Source">{lead.source || '—'}</Detail>
                        <Detail label="Owner">{lead.owner?.name ?? 'No owner'}</Detail>
                        <Detail label="Next follow-up">{day(lead.next_follow_up)}</Detail>
                        <Detail label="Expected close">{day(lead.expected_close)}</Detail>
                        <Detail label="Added">
                            <span suppressHydrationWarning>{day(lead.created_at)}</span>
                        </Detail>
                    </dl>
                    {lead.notes && (
                        <>
                            <h3 className="mt-5 mb-[6px] text-[12px] font-semibold text-ink-3">Notes</h3>
                            <p className="text-[13.5px] whitespace-pre-wrap text-ink-2 [overflow-wrap:anywhere]">
                                {lead.notes}
                            </p>
                        </>
                    )}
                </aside>
            </div>

            {action === 'edit' && (
                <LeadForm
                    base={base}
                    stages={stages}
                    members={members}
                    fields={fields}
                    lead={lead}
                    onClose={() => setAction(null)}
                />
            )}
            {action === 'delete' && (
                <FormModal
                    id={`delete-lead-${lead.id}`}
                    title="Delete lead"
                    description={`Permanently delete ${lead.name}, with its documents and timeline?`}
                    onClose={() => setAction(null)}
                >
                    <Form action={path} method="delete" className={cn(projectForm, projectFormInModal)}>
                        {({ processing }) => (
                            <div className={cn(projectFormActions, projectFormActionsInModal)}>
                                <button
                                    type="button"
                                    className={button}
                                    onClick={() => setAction(null)}
                                    disabled={processing}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className={cn(button, buttonDanger)} disabled={processing}>
                                    {processing ? 'Deleting…' : 'Delete lead'}
                                </button>
                            </div>
                        )}
                    </Form>
                </FormModal>
            )}
        </>
    );
}

function FieldValue({ field, value, day }: { field: LeadField; value: string; day: (value: string) => string }) {
    const link = 'text-brand-ink hover:underline';
    if (field.kind === 'checkbox') return value === 'true' ? 'Yes' : 'No';
    if (!value) return <span className="font-normal text-ink-4">—</span>;
    if (field.kind === 'date') return day(value);
    if (field.kind === 'number') return Number.isFinite(Number(value)) ? money(Number(value)) : value;
    if (field.kind === 'long_text') return <span className="font-normal whitespace-pre-wrap text-ink-2">{value}</span>;
    if (field.kind === 'email')
        return (
            <a className={link} href={`mailto:${value}`}>
                {value}
            </a>
        );
    if (field.kind === 'phone')
        return (
            <a className={link} href={`tel:${value}`}>
                {value}
            </a>
        );
    if (field.kind === 'link')
        return (
            <a className={link} href={value} target="_blank" rel="noreferrer noopener">
                {value}
            </a>
        );
    if (field.kind === 'multi_select')
        return (
            <span className="flex flex-wrap gap-[6px]">
                {value.split(', ').map((choice) => (
                    <span
                        key={choice}
                        className="rounded-full bg-tint px-[10px] py-[3px] text-[12.5px] font-[550] text-brand-ink"
                    >
                        {choice}
                    </span>
                ))}
            </span>
        );
    return value;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex items-baseline justify-between gap-4">
            <dt className="shrink-0 text-ink-3">{label}</dt>
            <dd className="min-w-0 text-right font-[550] text-ink">{children}</dd>
        </div>
    );
}
