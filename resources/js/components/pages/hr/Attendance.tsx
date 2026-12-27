import { useState } from 'react';
import { Field, FormDialog, HRForm, SectionHead } from './HRForm';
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
    return (
        <>
            {memberId !== 0 && (
                <section className="ts-onboarding-form sk-hr-punch">
                    <div>
                        <h2>Attendance</h2>
                        <strong className={`sk-hr-status${onBreak ? ' is-break' : clockedIn ? ' is-on' : ''}`}>
                            <i aria-hidden="true" />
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
                        <div className="sk-hr-actions is-primary">
                            {onBreak ? (
                                <HRForm action={punch + '/break'} method="patch" label="End break" />
                            ) : (
                                <>
                                    <HRForm
                                        action={punch}
                                        method={clockedIn ? 'patch' : 'post'}
                                        label={clockedIn ? 'Punch out' : 'Punch in'}
                                    />
                                    {clockedIn && <HRForm action={punch + '/break'} label="Start break" />}
                                </>
                            )}
                        </div>
                    )}
                    <div className="sk-hr-punch-foot">
                        <span>Forgot to punch? Send the times to HR for approval.</span>
                        <AdjustmentDialog action={requests} />
                    </div>
                </section>
            )}
            <section className="ts-onboarding-form">
                <SectionHead
                    title="Punch history"
                    hint={
                        admin ? 'Every punch in the organization. Times are in UTC.' : 'Your punches. Times are in UTC.'
                    }
                />
                {entries.length === 0 && <p className="sk-hr-empty">No attendance entries yet.</p>}
                <div className="sk-hr-records">
                    {entries.map((entry) => {
                        const pauses = breaksByEntry.get(entry.id) ?? [];
                        const worked = workMinutes(entry, pauses);
                        return (
                            <article key={entry.id} className="sk-hr-record">
                                <header>
                                    <span className="sk-roster-who">
                                        <strong>{employeeName(entry.member_id)}</strong>
                                        <small>{formatSpan(entry.clocked_in_at, entry.clocked_out_at)}</small>
                                    </span>
                                    {worked !== null ? (
                                        <span className="sk-hr-figure">
                                            {Math.floor(worked / 60)}h {worked % 60}m<small>worked</small>
                                        </span>
                                    ) : (
                                        <span className="sk-hr-badge is-good">Open</span>
                                    )}
                                </header>
                                {pauses.length > 0 && (
                                    <div className="sk-shift-chips">
                                        {pauses.map((item) => (
                                            <span key={item.id}>
                                                <b>Break</b>
                                                {clock(item.started_at)}–{item.ended_at ? clock(item.ended_at) : 'open'}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {((memberId !== 0 && entry.member_id === memberId) || admin) && (
                                    <div className="sk-hr-actions">
                                        {memberId !== 0 && entry.member_id === memberId && (
                                            <AdjustmentDialog action={requests} entry={entry} breaks={pauses} />
                                        )}
                                        {admin && (
                                            <FormDialog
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
                <section className="ts-onboarding-form">
                    <SectionHead
                        title="Adjustment requests"
                        hint={
                            admin
                                ? 'Approve or reject corrections your team asked for.'
                                : 'Corrections you asked HR to make.'
                        }
                    />
                    <div className="sk-hr-records">
                        {sortedRequests.map((request) => (
                            <article key={request.id} className="sk-hr-record">
                                <header>
                                    <span className="sk-roster-who">
                                        <strong>{employeeName(request.member_id)}</strong>
                                        <small>{formatSpan(request.proposed_in, request.proposed_out)}</small>
                                    </span>
                                    <span className={`sk-hr-badge is-${request.status}`}>{request.status}</span>
                                </header>
                                <p>{request.reason}</p>
                                {request.replace_breaks &&
                                    ((request.proposed_breaks?.length ?? 0) > 0 ? (
                                        <div className="sk-shift-chips">
                                            {request.proposed_breaks?.map((item) => (
                                                <span key={item.started_at}>
                                                    <b>Proposed break</b>
                                                    {clock(item.started_at)}–{clock(item.ended_at)}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p>No breaks proposed.</p>
                                    ))}
                                {request.status === 'pending' && (
                                    <div className="sk-hr-actions">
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
                <section className="ts-onboarding-form">
                    <SectionHead
                        title="Office network"
                        hint={
                            <>
                                Limit punches to your office Wi-Fi by listing its public IP address or CIDR range.
                                {clientIP && ` You are connected from ${clientIP}.`}
                            </>
                        }
                    >
                        <span className={`sk-hr-badge${restricted ? ' is-good' : ''}`}>
                            {restricted ? 'Office only' : 'Any network'}
                        </span>
                    </SectionHead>
                    <HRForm action={punch + '/network'} method="patch" label="Save network settings">
                        <Field label="Punches and breaks">
                            <select name="restricted" defaultValue={restricted ? 'on' : 'off'}>
                                <option value="off">Allow any network</option>
                                <option value="on">Allow listed office networks only</option>
                            </select>
                        </Field>
                        <Field label="Office addresses, one per line">
                            <textarea name="networks" maxLength={4000} rows={3} defaultValue={networks.join('\n')} />
                        </Field>
                    </HRForm>
                </section>
            )}
        </>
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
                <label className="sk-hr-check">
                    <input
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
                        <div key={row.id} className="sk-hr-break-row">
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
                                className="ts-button"
                                onClick={() => setRows(rows.filter((item) => item.id !== row.id))}
                            >
                                Remove
                            </button>
                        </div>
                    ))}
                    {rows.length < 12 && (
                        <button
                            type="button"
                            className="ts-button"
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
