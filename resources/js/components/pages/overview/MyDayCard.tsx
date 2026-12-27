import { Link, router } from '@inertiajs/react';
import { ArrowRight, CalendarBlank, Clock, Coffee, SignIn, SignOut, UsersThree } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

export type MyDay = {
    organization_id: number;
    organization_name: string;
    job_title: string;
    employee: boolean;
    clocked_in_at: string | null;
    on_break: boolean;
    can_punch: boolean;
    shift: { name: string; starts_at: string; ends_at: string; work_date: string; today: boolean } | null;
    leave: { policy: string; remaining: number; pending: number }[] | null;
    team: { clocked_in: number; leave_requests: number; attendance_requests: number } | null;
};

function usePunch(day: MyDay, returnTo: string) {
    const hr = `/organizations/${day.organization_id}/hr`;
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [since, setSince] = useState('');
    useEffect(() => {
        if (!day.clocked_in_at) return setSince('');
        const at = new Date(day.clocked_in_at);
        const time = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
        const sameDay = at.toDateString() === new Date().toDateString();
        setSince(sameDay ? time : `${at.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`);
    }, [day.clocked_in_at]);

    function punch(method: 'post' | 'patch', path: string) {
        setError('');
        router.visit(`${hr}${path}?return_to=${encodeURIComponent(returnTo)}`, {
            method,
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
            onError: (errors) => {
                setBusy(false);
                setError(Object.values(errors)[0] ?? 'That did not work. Try again.');
            },
        });
    }
    return { hr, busy, error, since, punch };
}

/** The punch control at the top of a branch's Overview, so starting the day takes one click. */
export function HeroPunch({ day, returnTo }: { day: MyDay; returnTo: string }) {
    const { busy, error, since, punch } = usePunch(day, returnTo);
    if (!day.employee) return null;
    const punchedIn = !!day.clocked_in_at;
    return (
        <div className="sk-hero-punch">
            <span className={punchedIn ? (day.on_break ? 'is-break' : 'is-on') : ''} role="status">
                <i aria-hidden="true" />
                <span suppressHydrationWarning>
                    {error ||
                        (day.on_break
                            ? 'On break'
                            : punchedIn
                              ? `Punched in${since ? ` since ${since}` : ''}`
                              : 'Not punched in')}
                </span>
            </span>
            {!day.can_punch ? (
                <small>Office network only</small>
            ) : day.on_break ? (
                <button disabled={busy} onClick={() => punch('patch', '/attendance/break')}>
                    <Coffee size={15} /> End break
                </button>
            ) : punchedIn ? (
                <>
                    <button className="is-quiet" disabled={busy} onClick={() => punch('post', '/attendance/break')}>
                        <Coffee size={15} /> Break
                    </button>
                    <button disabled={busy} onClick={() => punch('patch', '/attendance')}>
                        <SignOut size={15} /> Punch out
                    </button>
                </>
            ) : (
                <button disabled={busy} onClick={() => punch('post', '/attendance')}>
                    <SignIn size={15} /> Punch in
                </button>
            )}
        </div>
    );
}

export default function MyDayCard({ day, returnTo }: { day: MyDay; returnTo: string }) {
    const { hr, busy, error, since, punch } = usePunch(day, returnTo);

    const clockedIn = !!day.clocked_in_at;
    const leave = day.leave ?? [];
    const pendingDays = leave.reduce((sum, item) => sum + item.pending, 0);

    return (
        <section className="sk-day" aria-labelledby="my-day-heading">
            <header className="sk-day-heading">
                <div>
                    <h2 id="my-day-heading">My day</h2>
                    <span className="ts-caption">
                        {day.organization_name}
                        {day.job_title ? ` · ${day.job_title}` : ''}
                    </span>
                </div>
                <Link href={hr} className="sk-panel-link">
                    Open HR <ArrowRight size={13} />
                </Link>
            </header>
            <div className="sk-day-cells">
                {day.employee && (
                    <div className="sk-day-cell">
                        <span className="sk-day-label">
                            <Clock size={15} /> Attendance
                        </span>
                        <strong className={clockedIn ? (day.on_break ? 'is-break' : 'is-on') : ''}>
                            <i aria-hidden="true" />
                            {day.on_break ? 'On break' : clockedIn ? 'Punched in' : 'Not punched in'}
                        </strong>
                        <small suppressHydrationWarning>
                            {clockedIn ? (since ? `Since ${since}` : 'Today') : 'Start your day when you’re ready'}
                        </small>
                        {day.can_punch ? (
                            <div className="sk-day-actions">
                                {day.on_break ? (
                                    <button
                                        className="ts-button ts-primary"
                                        disabled={busy}
                                        onClick={() => punch('patch', '/attendance/break')}
                                    >
                                        <Coffee size={16} /> End break
                                    </button>
                                ) : clockedIn ? (
                                    <>
                                        <button
                                            className="ts-button ts-primary"
                                            disabled={busy}
                                            onClick={() => punch('patch', '/attendance')}
                                        >
                                            <SignOut size={16} /> Punch out
                                        </button>
                                        <button
                                            className="ts-button"
                                            disabled={busy}
                                            onClick={() => punch('post', '/attendance/break')}
                                        >
                                            <Coffee size={16} /> Break
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        className="ts-button ts-primary"
                                        disabled={busy}
                                        onClick={() => punch('post', '/attendance')}
                                    >
                                        <SignIn size={16} /> Punch in
                                    </button>
                                )}
                            </div>
                        ) : (
                            <small>Connect to an approved office network to punch in or out.</small>
                        )}
                        {error && (
                            <small className="ts-error" role="alert">
                                {error}
                            </small>
                        )}
                    </div>
                )}
                {day.employee && (
                    <div className="sk-day-cell">
                        <span className="sk-day-label">
                            <CalendarBlank size={15} /> {day.shift && !day.shift.today ? 'Next shift' : 'Today’s shift'}
                        </span>
                        {day.shift ? (
                            <>
                                <strong>
                                    {day.shift.starts_at} – {day.shift.ends_at}
                                </strong>
                                <small>
                                    {day.shift.name}
                                    {day.shift.today ? '' : ` · ${formatDay(day.shift.work_date)}`}
                                </small>
                            </>
                        ) : (
                            <>
                                <strong className="is-quiet">No shift scheduled</strong>
                                <small>Published shifts show up here.</small>
                            </>
                        )}
                    </div>
                )}
                {day.employee && (
                    <div className="sk-day-cell">
                        <span className="sk-day-label">
                            <CalendarBlank size={15} /> Leave
                        </span>
                        {leave.length ? (
                            <ul className="sk-day-leave">
                                {leave.slice(0, 3).map((item) => (
                                    <li key={item.policy}>
                                        <span>{item.policy}</span>
                                        <b>
                                            {item.remaining} {item.remaining === 1 ? 'day' : 'days'} left
                                        </b>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <strong className="is-quiet">No leave policy yet</strong>
                        )}
                        {pendingDays > 0 && (
                            <small>
                                {pendingDays} {pendingDays === 1 ? 'day' : 'days'} waiting for approval
                            </small>
                        )}
                    </div>
                )}
                {day.team && (
                    <div className="sk-day-cell">
                        <span className="sk-day-label">
                            <UsersThree size={15} /> Team today
                        </span>
                        <ul className="sk-day-leave">
                            <li>
                                <span>Clocked in now</span>
                                <b>{day.team.clocked_in}</b>
                            </li>
                            <li>
                                <span>Leave requests to review</span>
                                <b>{day.team.leave_requests}</b>
                            </li>
                            <li>
                                <span>Attendance requests to review</span>
                                <b>{day.team.attendance_requests}</b>
                            </li>
                        </ul>
                    </div>
                )}
            </div>
        </section>
    );
}

function formatDay(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
}
