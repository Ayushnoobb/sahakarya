import { useState } from 'react';
import {
    actions,
    badge,
    card,
    cardEmptyNote,
    chip,
    chipName,
    chips,
    Field,
    fieldRow,
    fieldsetButton,
    figure,
    figureUnit,
    FormDialog,
    HRForm,
    record,
    recordHead,
    recordNote,
    records,
    rowButton,
    rowTrigger,
    SectionHead,
    who,
    whoDetail,
} from './HRForm';
import { cn } from '@/lib/utils';
import { clock, formatSpan } from './format';

export type AttendanceEntry = { id: number; member_id: number; clocked_in_at: string; clocked_out_at: string | null };
export type AttendanceBreak = { id: number; entry_id: number; started_at: string; ended_at: string | null };
export type Adjustment = {
    id: number;
    member_id: number;
    proposed_in: string;
    proposed_out: string;
    reason: string;
    status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
    replace_breaks: boolean;
    proposed_breaks: { started_at: string; ended_at: string }[] | null;
};

export default function Attendance({
    base,
    entries,
    breaks,
    adjustments,
    memberId,
    admin,
    clockedIn,
    onBreak,
    restricted,
    canPunch,
    networks,
    clientIP,
    employeeName,
}: {
    base: string;
    entries: AttendanceEntry[];
    breaks: AttendanceBreak[];
    adjustments: Adjustment[];
    memberId: number;
    admin: boolean;
    clockedIn: boolean;
    onBreak: boolean;
    restricted: boolean;
    canPunch: boolean;
    networks: string[];
    clientIP?: string;
    employeeName: (id: number) => string;
}) {
    const punch = base + '/attendance';
    const requests = base + '/attendance-adjustments';
    const breaksByEntry = new Map<number, AttendanceBreak[]>();
    for (const item of breaks) {
        const group = breaksByEntry.get(item.entry_id) ?? [];
        group.push(item);
        breaksByEntry.set(item.entry_id, group);
    }
    const sortedRequests = [...adjustments].sort(
        (a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'),
    );
    const status = onBreak ? 'On break' : clockedIn ? 'Punched in' : 'Punched out';
    const punchButton = cn(
        rowButton,
        'min-h-11 border-transparent bg-ink px-[22px] py-[10px] text-surface shadow-none',
    );
    const punchPrimary = cn(punchButton, 'hover:border-transparent hover:bg-ink');
    const punchSecondary = cn(punchButton, 'border-line bg-surface text-ink hover:border-line hover:bg-surface');
    return (
        <>
            {memberId !== 0 && (
                <section className={cn(card, 'flex flex-wrap items-center gap-x-7 gap-y-4')}>
                    <div className="min-w-[220px] flex-1">
                        <h2 className="m-0 text-[17px] font-semibold tracking-[-0.15px]">Attendance</h2>
                        <strong className="flex items-center gap-[10px] text-[30px] font-[650] tracking-[-0.03em]">
                            <i
                                aria-hidden="true"
                                className={cn(
                                    'h-[11px] w-[11px] rounded-full bg-ink-4',
                                    onBreak
                                        ? 'bg-[#f59e0b] shadow-[0_0_0_5px_#f59e0b33]'
                                        : clockedIn && 'bg-[#22c55e] shadow-[0_0_0_5px_#22c55e33]',
                                )}
                            />
                            {status}
                        </strong>
                        {!canPunch && (
                            <p>
                                Connect to an approved office network to punch or record a break. You can still request
                                an adjustment.
                            </p>
                        )}
                    </div>
                    {canPunch && (
                        <div className={actions}>
                            {onBreak ? (
                                <HRForm
                                    action={punch + '/break'}
                                    method="patch"
                                    label="End break"
                                    buttonClassName={punchPrimary}
                                />
                            ) : (
                                <>
                                    <HRForm
                                        action={punch}
                                        method={clockedIn ? 'patch' : 'post'}
                                        label={clockedIn ? 'Punch out' : 'Punch in'}
                                        buttonClassName={punchPrimary}
                                    />
                                    {clockedIn && (
                                        <HRForm
                                            action={punch + '/break'}
                                            label="Start break"
                                            buttonClassName={punchSecondary}
                                        />
                                    )}
                                </>
                            )}
                        </div>
                    )}
                    <div className="flex basis-full flex-wrap items-center justify-between gap-[10px] border-t border-line pt-[14px] text-[13px] text-ink-3">
                        <span>Forgot to punch? Send the times to HR for approval.</span>
                        <AdjustmentDialog action={requests} />
                    </div>
                </section>
            )}
            <section className={card}>
                <SectionHead
                    title="Punch history"
                    hint={
                        admin ? 'Every punch in the organization. Times are in UTC.' : 'Your punches. Times are in UTC.'
                    }
                />
                {entries.length === 0 && <p className={cardEmptyNote}>No attendance entries yet.</p>}
                <div className={records}>
                    {entries.map((entry) => {
                        const pauses = breaksByEntry.get(entry.id) ?? [];
                        const worked = workMinutes(entry, pauses);
                        return (
                            <article key={entry.id} className={record}>
                                <header className={recordHead}>
                                    <span className={who}>
                                        <strong>{employeeName(entry.member_id)}</strong>
                                        <small className={whoDetail}>
                                            {formatSpan(entry.clocked_in_at, entry.clocked_out_at)}
                                        </small>
                                    </span>
                                    {worked !== null ? (
                                        <span className={figure}>
                                            {Math.floor(worked / 60)}h {worked % 60}m
                                            <small className={figureUnit}>worked</small>
                                        </span>
                                    ) : (
                                        <span className={badge('good')}>Open</span>
                                    )}
                                </header>
                                {pauses.length > 0 && (
                                    <div className={chips}>
                                        {pauses.map((item) => (
                                            <span key={item.id} className={cn(chip, 'bg-surface')}>
                                                <b className={chipName}>Break</b>
                                                {clock(item.started_at)}–{item.ended_at ? clock(item.ended_at) : 'open'}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {((memberId !== 0 && entry.member_id === memberId) || admin) && (
                                    <div className={actions}>
                                        {memberId !== 0 && entry.member_id === memberId && (
                                            <AdjustmentDialog action={requests} entry={entry} breaks={pauses} />
                                        )}
                                        {admin && (
                                            <FormDialog
                                                triggerClassName={rowTrigger}
                                                trigger="Correct times"
                                                title="Correct punch times"
                                                description={`${employeeName(entry.member_id)} · the change is recorded in the audit trail.`}
                                                action={punch + '/' + entry.id}
                                                method="patch"
                                                label="Save correction"
                                            >
                                                <PunchFields entry={entry} />
                                            </FormDialog>
                                        )}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            </section>
            {sortedRequests.length > 0 && (
                <section className={card}>
                    <SectionHead
                        title="Adjustment requests"
                        hint={
                            admin
                                ? 'Approve or reject corrections your team asked for.'
                                : 'Corrections you asked HR to make.'
                        }
                    />
                    <div className={records}>
                        {sortedRequests.map((request) => (
                            <article key={request.id} className={record}>
                                <header className={recordHead}>
                                    <span className={who}>
                                        <strong>{employeeName(request.member_id)}</strong>
                                        <small className={whoDetail}>
                                            {formatSpan(request.proposed_in, request.proposed_out)}
                                        </small>
                                    </span>
                                    <span className={badge(request.status)}>{request.status}</span>
                                </header>
                                <p className={recordNote}>{request.reason}</p>
                                {request.replace_breaks &&
                                    ((request.proposed_breaks?.length ?? 0) > 0 ? (
                                        <div className={chips}>
                                            {request.proposed_breaks?.map((item) => (
                                                <span key={item.started_at} className={cn(chip, 'bg-surface')}>
                                                    <b className={chipName}>Proposed break</b>
                                                    {clock(item.started_at)}–{clock(item.ended_at)}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className={recordNote}>No breaks proposed.</p>
                                    ))}
                                {request.status === 'pending' && (
                                    <div className={actions}>
                                        {request.member_id === memberId && (
                                            <Review
                                                action={requests + '/' + request.id}
                                                status="withdrawn"
                                                label="Withdraw"
                                            />
                                        )}
                                        {admin && request.member_id !== memberId && (
                                            <>
                                                <Review
                                                    action={requests + '/' + request.id}
                                                    status="approved"
                                                    label="Approve"
                                                />
                                                <Review
                                                    action={requests + '/' + request.id}
                                                    status="rejected"
                                                    label="Reject"
                                                />
                                            </>
                                        )}
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                </section>
            )}
            {admin && (
                <section className={card}>
                    <SectionHead
                        title="Office network"
                        hint={<>Limit punches to your office Wi-Fi by listing its public IP address or CIDR range.</>}
                    >
                        <FormDialog
                            trigger="Change"
                            title="Office network"
                            description={
                                clientIP
                                    ? `You are connected from ${clientIP}. Add it to the list if this is the office.`
                                    : 'List the public IP addresses or CIDR ranges of your offices.'
                            }
                            action={punch + '/network'}
                            method="patch"
                            label="Save"
                        >
                            <NetworkFields restricted={restricted} networks={networks} />
                        </FormDialog>
                    </SectionHead>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className={badge(restricted ? 'good' : undefined)}>
                            {restricted ? 'Office only' : 'Any network'}
                        </span>
                        {restricted ? (
                            <div className={chips}>
                                {networks.map((network) => (
                                    <span key={network} className={chip}>
                                        {network}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="m-0 text-[13.5px] text-ink-2">Employees can punch in from anywhere.</p>
                        )}
                    </div>
                </section>
            )}
        </>
    );
}

function NetworkFields({ restricted, networks }: { restricted: boolean; networks: string[] }) {
    const [limited, setLimited] = useState(restricted);
    return (
        <div className="col-span-full grid gap-[14px]">
            <Field label="Punches and breaks">
                <select
                    name="restricted"
                    value={limited ? 'on' : 'off'}
                    onChange={(event) => setLimited(event.currentTarget.value === 'on')}
                >
                    <option value="off">Allow any network</option>
                    <option value="on">Allow listed office networks only</option>
                </select>
            </Field>
            <Field label="Office addresses, one per line">
                <textarea
                    name="networks"
                    maxLength={4000}
                    rows={4}
                    placeholder={'203.0.113.10\n198.51.100.0/24'}
                    defaultValue={networks.join('\n')}
                    required={limited}
                />
            </Field>
        </div>
    );
}

function AdjustmentDialog({
    action,
    entry,
    breaks = [],
}: {
    action: string;
    entry?: AttendanceEntry;
    breaks?: AttendanceBreak[];
}) {
    return (
        <FormDialog
            wide
            triggerClassName={entry ? rowTrigger : undefined}
            trigger={entry ? 'Request adjustment' : 'Report a missed shift'}
            title={entry ? 'Request an adjustment' : 'Report a missed shift'}
            description="Enter the correct times in UTC. An HR admin reviews the request."
            action={action}
            label="Send request"
        >
            <AdjustmentFields entry={entry} breaks={breaks} />
        </FormDialog>
    );
}

function AdjustmentFields({ entry, breaks }: { entry?: AttendanceEntry; breaks: AttendanceBreak[] }) {
    const [replace, setReplace] = useState(!entry);
    const [rows, setRows] = useState(breaks);
    const [nextID, setNextID] = useState(-1);
    return (
        <>
            {entry && <input name="entry_id" type="hidden" value={entry.id} />}
            <PunchFields entry={entry} />
            {entry && (
                <label className="col-span-full flex cursor-pointer items-center gap-[9px] text-[13.5px] font-[550] text-ink-2">
                    <input
                        className="h-[17px] w-[17px] accent-brand"
                        name="replace_breaks"
                        type="checkbox"
                        value="yes"
                        checked={replace}
                        onChange={(event) => setReplace(event.currentTarget.checked)}
                    />
                    Replace the recorded breaks too
                </label>
            )}
            {replace && (
                <fieldset>
                    <legend>Breaks (UTC)</legend>
                    {rows.map((row, index) => (
                        <div key={row.id} className={fieldRow}>
                            <Field label="Break start">
                                <input
                                    name={`breaks[${index}][start]`}
                                    type="datetime-local"
                                    defaultValue={row.started_at.slice(0, 16)}
                                    required
                                />
                            </Field>
                            <Field label="Break end">
                                <input
                                    name={`breaks[${index}][end]`}
                                    type="datetime-local"
                                    defaultValue={row.ended_at?.slice(0, 16)}
                                    required
                                />
                            </Field>
                            <button
                                type="button"
                                className={fieldsetButton}
                                onClick={() => setRows(rows.filter((item) => item.id !== row.id))}
                            >
                                Remove
                            </button>
                        </div>
                    ))}
                    {rows.length < 12 && (
                        <button
                            type="button"
                            className={fieldsetButton}
                            onClick={() => {
                                setRows([
                                    ...rows,
                                    { id: nextID, entry_id: entry?.id ?? 0, started_at: '', ended_at: null },
                                ]);
                                setNextID(nextID - 1);
                            }}
                        >
                            Add a break
                        </button>
                    )}
                </fieldset>
            )}
        </>
    );
}

function PunchFields({ entry }: { entry?: AttendanceEntry }) {
    return (
        <>
            <Field label="Punch in (UTC)">
                <input
                    name="clock_in"
                    type="datetime-local"
                    defaultValue={entry?.clocked_in_at.slice(0, 16)}
                    required
                />
            </Field>
            <Field label="Punch out (UTC)">
                <input
                    name="clock_out"
                    type="datetime-local"
                    defaultValue={entry?.clocked_out_at?.slice(0, 16)}
                    required
                />
            </Field>
            <Field label="Reason">
                <input name="reason" maxLength={255} placeholder="What happened?" required />
            </Field>
        </>
    );
}

function Review({ action, status, label }: { action: string; status: string; label: string }) {
    return (
        <HRForm action={action} method="patch" label={label}>
            <input type="hidden" name="status" value={status} />
        </HRForm>
    );
}

function workMinutes(entry: AttendanceEntry, breaks: AttendanceBreak[]) {
    if (!entry.clocked_out_at) return null;
    const duration = Date.parse(entry.clocked_out_at) - Date.parse(entry.clocked_in_at);
    const paused = breaks.reduce(
        (sum, item) => sum + (item.ended_at ? Date.parse(item.ended_at) - Date.parse(item.started_at) : 0),
        0,
    );
    return Math.max(0, Math.floor((duration - paused) / 60000));
}
