import { Link, router } from '@inertiajs/react';
import { ArrowRight, CalendarBlank, Clock, Coffee, SignIn, SignOut, UsersThree } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { button, buttonPrimary, caption } from '@/lib/ui';
import { cn } from '@/lib/utils';

const heroButton =
    'inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-[13px] py-1.5 text-[12.5px] font-[650] whitespace-nowrap text-[#101117] [transition:transform_0.15s] hover:enabled:[transform:translateY(-1px)] disabled:cursor-wait disabled:opacity-60';
const dot = {
    on: 'bg-[#22c55e] shadow-[0_0_0_4px_#22c55e33]',
    break: 'bg-[#f59e0b] shadow-[0_0_0_4px_#f59e0b33]',
};
const cell = 'flex min-w-0 flex-col gap-1.5 rounded-[18px] bg-surface-2 px-[18px] py-4';
const cellLabel = 'inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-3';
const cellValue = 'mt-1 flex items-center gap-2 text-[21px] leading-[1.2] font-[650] tracking-[-0.4px] text-ink';
const cellQuiet = 'text-[16px] leading-[1.2] font-semibold text-ink-3';
const cellNote = 'text-[12.5px] leading-[1.4] text-ink-3';
const rows = 'mx-0 mt-1.5 mb-0 grid list-none gap-2 p-0';
const row = 'flex items-baseline justify-between gap-3 text-[13.5px]';
const rowName = 'overflow-hidden text-ellipsis whitespace-nowrap text-ink-2';
const rowValue = 'shrink-0 font-[650]';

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
        <div className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[#ffffff26] bg-[#ffffff14] py-1 pr-1 pl-3.5 text-[12.5px] font-[550] [backdrop-filter:blur(8px)] max-[640px]:order-3 max-[640px]:ml-0 max-[640px]:w-full max-[640px]:justify-between">
            <span className="mr-1.5 inline-flex items-center gap-2 whitespace-nowrap" role="status">
                <i
                    aria-hidden="true"
                    className={cn('size-2 rounded-full bg-[#8b90a3]', punchedIn && (day.on_break ? dot.break : dot.on))}
                />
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
                <small className="pr-2.5 text-[#ffffffb3]">Office network only</small>
            ) : day.on_break ? (
                <button className={heroButton} disabled={busy} onClick={() => punch('patch', '/attendance/break')}>
                    <Coffee size={15} /> End break
                </button>
            ) : punchedIn ? (
                <>
                    <button
                        className={cn(heroButton, 'bg-[#ffffff1f] text-white')}
                        disabled={busy}
                        onClick={() => punch('post', '/attendance/break')}
                    >
                        <Coffee size={15} /> Break
                    </button>
                    <button className={heroButton} disabled={busy} onClick={() => punch('patch', '/attendance')}>
                        <SignOut size={15} /> Punch out
                    </button>
                </>
            ) : (
                <button className={heroButton} disabled={busy} onClick={() => punch('post', '/attendance')}>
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
        <section
            className="min-w-0 rounded-[24px] border border-line bg-surface px-6 py-[22px] shadow-(--shadow-sm) [grid-area:day] max-[1100px]:[grid-area:auto/span_12]"
            aria-labelledby="my-day-heading"
        >
            <header className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 id="my-day-heading" className="m-0 text-[17px] font-[650] tracking-[-0.2px]">
                        My day
                    </h2>
                    <span className={caption}>
                        {day.organization_name}
                        {day.job_title ? ` · ${day.job_title}` : ''}
                    </span>
                </div>
                <Link
                    href={hr}
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand-ink hover:underline hover:underline-offset-[3px]"
                >
                    Open HR <ArrowRight size={13} />
                </Link>
            </header>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3">
                {day.employee && (
                    <div className={cell}>
                        <span className={cellLabel}>
                            <Clock size={15} /> Attendance
                        </span>
                        <strong className={cellValue}>
                            <i
                                aria-hidden="true"
                                className={cn(
                                    'size-[9px] shrink-0 rounded-full bg-ink-4',
                                    clockedIn && (day.on_break ? dot.break : dot.on),
                                )}
                            />
                            {day.on_break ? 'On break' : clockedIn ? 'Punched in' : 'Not punched in'}
                        </strong>
                        <small className={cellNote} suppressHydrationWarning>
                            {clockedIn ? (since ? `Since ${since}` : 'Today') : 'Start your day when you’re ready'}
                        </small>
                        {day.can_punch ? (
                            <div className="mt-auto flex flex-wrap gap-2 pt-2.5">
                                {day.on_break ? (
                                    <button
                                        className={cn(button, buttonPrimary, 'px-[13px]')}
                                        disabled={busy}
                                        onClick={() => punch('patch', '/attendance/break')}
                                    >
                                        <Coffee size={16} /> End break
                                    </button>
                                ) : clockedIn ? (
                                    <>
                                        <button
                                            className={cn(button, buttonPrimary, 'px-[13px]')}
                                            disabled={busy}
                                            onClick={() => punch('patch', '/attendance')}
                                        >
                                            <SignOut size={16} /> Punch out
                                        </button>
                                        <button
                                            className={cn(button, 'px-[13px]')}
                                            disabled={busy}
                                            onClick={() => punch('post', '/attendance/break')}
                                        >
                                            <Coffee size={16} /> Break
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        className={cn(button, buttonPrimary, 'px-[13px]')}
                                        disabled={busy}
                                        onClick={() => punch('post', '/attendance')}
                                    >
                                        <SignIn size={16} /> Punch in
                                    </button>
                                )}
                            </div>
                        ) : (
                            <small className={cellNote}>
                                Connect to an approved office network to punch in or out.
                            </small>
                        )}
                        {error && (
                            <small className={cn(cellNote, 'my-2')} role="alert">
                                {error}
                            </small>
                        )}
                    </div>
                )}
                {day.employee && (
                    <div className={cell}>
                        <span className={cellLabel}>
                            <CalendarBlank size={15} /> {day.shift && !day.shift.today ? 'Next shift' : 'Today’s shift'}
                        </span>
                        {day.shift ? (
                            <>
                                <strong className={cellValue}>
                                    {day.shift.starts_at} – {day.shift.ends_at}
                                </strong>
                                <small className={cellNote}>
                                    {day.shift.name}
                                    {day.shift.today ? '' : ` · ${formatDay(day.shift.work_date)}`}
                                </small>
                            </>
                        ) : (
                            <>
                                <strong className={cn(cellValue, cellQuiet)}>No shift scheduled</strong>
                                <small className={cellNote}>Published shifts show up here.</small>
                            </>
                        )}
                    </div>
                )}
                {day.employee && (
                    <div className={cell}>
                        <span className={cellLabel}>
                            <CalendarBlank size={15} /> Leave
                        </span>
                        {leave.length ? (
                            <ul className={rows}>
                                {leave.slice(0, 3).map((item) => (
                                    <li key={item.policy} className={row}>
                                        <span className={rowName}>{item.policy}</span>
                                        <b className={rowValue}>
                                            {item.remaining} {item.remaining === 1 ? 'day' : 'days'} left
                                        </b>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <strong className={cn(cellValue, cellQuiet)}>No leave policy yet</strong>
                        )}
                        {pendingDays > 0 && (
                            <small className={cellNote}>
                                {pendingDays} {pendingDays === 1 ? 'day' : 'days'} waiting for approval
                            </small>
                        )}
                    </div>
                )}
                {day.team && (
                    <div className={cell}>
                        <span className={cellLabel}>
                            <UsersThree size={15} /> Team today
                        </span>
                        <ul className={rows}>
                            <li className={row}>
                                <span className={rowName}>Clocked in now</span>
                                <b className={rowValue}>{day.team.clocked_in}</b>
                            </li>
                            <li className={row}>
                                <span className={rowName}>Leave requests to review</span>
                                <b className={rowValue}>{day.team.leave_requests}</b>
                            </li>
                            <li className={row}>
                                <span className={rowName}>Attendance requests to review</span>
                                <b className={rowValue}>{day.team.attendance_requests}</b>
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
