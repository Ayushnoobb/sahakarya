import { formatCalendarDate, useCalendar } from '@/lib/calendar';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ChartBar, Check, Clock, FileText, Money, Sun, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { ColumnChart, ShareBar } from '@/components/pages/hr/Charts';
import Avatar from '@/components/ui/Avatar';
import Documents, { type Document } from '@/components/pages/hr/Documents';
import {
    amount,
    amountLabel,
    amountsFour,
    amountValue,
    badge,
    card,
    cardEmptyNote,
    Field,
    FormDialog,
    headActions,
    roleLabels,
    RoleField,
    SectionHead,
    type Member,
} from '@/components/pages/hr/HRForm';
import Salaries, { type PayrollRules, type Salary } from '@/components/pages/hr/Salaries';
import { clock, useHRDates } from '@/components/pages/hr/format';
import TeamLayout from '@/layouts/TeamLayout';
import { table, tableWrap } from '@/lib/ui';
import { cn } from '@/lib/utils';

const stat = cn(amount, 'shadow-[var(--shadow-1,0_1px_2px_rgb(0_0_0/0.05))]');
const statNote = 'mt-1 block text-[12px] text-ink-3';

type ShiftDay = {
    work_date: string;
    shift: string;
    starts_at: string;
    punched_in_at: string | null;
    status: 'on_time' | 'late' | 'absent' | 'leave' | 'upcoming';
    late_minutes: number;
};

type Week = { week: string; value: number };

const tabs = [
    { id: 'overview', label: 'Overview', icon: ChartBar },
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'salary', label: 'Salary', icon: Money },
    { id: 'contracts', label: 'Contracts', icon: FileText },
] as const;

type Props = {
    organization: { id: number; name: string };
    manager: boolean;
    admin: boolean;
    finance: boolean;
    sections: string[];
    leave: { id: number; policy: string; starts_on: string; ends_on: string; days: number; status: string }[];
    employee: {
        id: number;
        user_id: number;
        name: string;
        email: string;
        role: Member['role'];
        job_title: string;
        active: boolean;
        joined_at: string;
        owner: boolean;
        supervisor_id: number | null;
    };
    colleagues: { id: number; name: string; job_title: string; supervisor_id: number | null }[];
    salaries: Salary[];
    payrollRules: PayrollRules;
    documents: Document[];
    punctuality: {
        days: number;
        scheduled: number;
        on_time: number;
        late: number;
        absent: number;
        on_leave: number;
        average_late: number;
        days_punched: number;
        recent: ShiftDay[];
        hours: Week[];
    };
    performance: {
        open: number;
        overdue: number;
        completed: number;
        recent: number;
        due: number;
        due_on_time: number;
        weekly: Week[];
    };
};

const statusLabel = { on_time: 'On time', late: 'Late', absent: 'Absent', leave: 'On leave', upcoming: 'Upcoming' };

export default function Employee({
    organization,
    manager,
    admin,
    finance,
    sections,
    leave,
    employee,
    colleagues,
    salaries,
    payrollRules,
    documents,
    punctuality,
    performance,
}: Props) {
    const calendar = useCalendar();
    const { formatDay, formatMonth } = useHRDates();
    const base = `/organizations/${organization.id}/hr`;
    const here = `${base}/employees/${employee.id}`;
    const back = (section: string) => `?return_to=${encodeURIComponent(`${here}#${section}`)}`;
    const query = back('overview');
    const supervisor = colleagues.find((person) => person.id === employee.supervisor_id);
    const reportsTo = (id: number): boolean => {
        const person = colleagues.find((other) => other.id === id);
        return !!person?.supervisor_id && (person.supervisor_id === employee.id || reportsTo(person.supervisor_id));
    };
    const member: Member = {
        id: employee.id,
        name: employee.name,
        job_title: employee.job_title,
        role: employee.role,
        active: employee.active,
    };
    const onTime = rate(punctuality.on_time, punctuality.scheduled);
    const delivered = rate(performance.due_on_time, performance.due);
    const shown = tabs.filter((item) => sections.includes(item.id));
    const [tab, setTab] = useState<string>(shown[0].id);
    const auth = usePage<{ auth: { id: number } }>().props.auth;
    // The tab lives in the URL hash so saving from a dialog or reloading keeps it.
    useEffect(() => {
        const sync = () => {
            const wanted = window.location.hash.slice(1);
            setTab(shown.some((item) => item.id === wanted) ? wanted : shown[0].id);
        };
        sync();
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, []);
    const shifts = [...punctuality.recent].reverse();

    return (
        <TeamLayout>
            <Head title={`${employee.name} · ${organization.name}`} />
            <div className="grid gap-[18px]">
                {admin && (
                    <Link
                        href="/dashboard"
                        className="inline-flex w-fit items-center gap-[6px] text-[13px] font-semibold text-ink-3 hover:text-ink"
                    >
                        <ArrowLeft size={15} aria-hidden /> People
                    </Link>
                )}
                <header className="flex flex-wrap items-center gap-[18px]">
                    <Avatar name={employee.name} size="xl" />
                    <div className="min-w-[240px] flex-1">
                        <h1 className="m-0 text-[26px] leading-[1.15] font-[650] tracking-[-0.02em]">
                            {employee.name}
                        </h1>
                        <p className="mt-1 mb-0 text-[14px] text-ink-3">
                            {employee.job_title || 'No job title'} · {employee.email}
                        </p>
                        <p className="mt-1 mb-0 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-3">
                            <span className={badge()}>{roleLabels[employee.role]}</span>
                            {employee.owner && <span className={badge()}>Owner</span>}
                            {!employee.active && <span className={badge('draft')}>Removed from HR</span>}
                            <span>
                                In {organization.name} since {formatMonth(employee.joined_at)}
                            </span>
                            <span>{supervisor ? `Reports to ${supervisor.name}` : 'No supervisor'}</span>
                        </p>
                    </div>
                    {admin && (
                        <div className={headActions}>
                            {employee.active && (
                                <FormDialog
                                    triggerClassName="min-w-auto"
                                    trigger="Set supervisor"
                                    title={`Supervisor · ${employee.name}`}
                                    description="Who this person reports to in the organization hierarchy."
                                    action={`${base}/members/${employee.id}/supervisor${query}`}
                                    method="put"
                                    label="Save"
                                >
                                    <Field label="Reports to">
                                        <select name="supervisor_id" defaultValue={employee.supervisor_id ?? ''}>
                                            <option value="">No supervisor</option>
                                            {colleagues
                                                .filter((person) => person.id !== employee.id && !reportsTo(person.id))
                                                .map((person) => (
                                                    <option key={person.id} value={person.id}>
                                                        {person.name}
                                                        {person.job_title ? ` · ${person.job_title}` : ''}
                                                    </option>
                                                ))}
                                        </select>
                                    </Field>
                                </FormDialog>
                            )}
                        </div>
                    )}
                    {manager && (!employee.owner || employee.user_id === auth.id) && (
                        <div className={headActions}>
                            <FormDialog
                                triggerClassName="min-w-auto"
                                trigger="Edit details"
                                title={`HR details · ${employee.name}`}
                                description="Job title and HR role across the organization."
                                action={`${base}/people/${employee.user_id}${query}`}
                                method="put"
                                label="Save"
                            >
                                <Field label="Job title">
                                    <input
                                        name="job_title"
                                        maxLength={100}
                                        defaultValue={employee.job_title}
                                        placeholder="Optional"
                                    />
                                </Field>
                                <RoleField value={employee.role} />
                            </FormDialog>
                            {employee.active && (
                                <FormDialog
                                    danger
                                    triggerClassName="min-w-auto"
                                    trigger="Remove from HR"
                                    title={`Remove ${employee.name} from HR?`}
                                    description="They lose attendance, leave and payroll access. Their records are kept, and they stay in their branches."
                                    action={`${base}/members/${employee.id}?return_to=people`}
                                    method="delete"
                                    label="Remove from HR"
                                />
                            )}
                        </div>
                    )}
                </header>

                <div
                    className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-[18px] border border-line bg-surface p-[5px] [scrollbar-width:none]"
                    role="tablist"
                    aria-label="Profile sections"
                >
                    {shown.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            className="inline-flex shrink-0 items-center gap-2 rounded-[13px] px-[15px] py-[9px] text-[13.5px] font-semibold text-ink-2 hover:bg-surface-2 aria-selected:bg-ink aria-selected:text-surface aria-selected:hover:bg-ink"
                            aria-selected={tab === item.id}
                            onClick={() => (window.location.hash = item.id)}
                        >
                            <item.icon size={16} aria-hidden /> {item.label}
                        </button>
                    ))}
                </div>
                {tab === 'overview' && (
                    <>
                        <dl className={amountsFour}>
                            <div className={stat}>
                                <dt className={amountLabel}>On-time arrivals</dt>
                                <dd className={amountValue}>{onTime ?? '—'}</dd>
                                <small className={statNote}>
                                    {punctuality.scheduled
                                        ? `${punctuality.on_time} of ${punctuality.scheduled} shifts`
                                        : 'No shifts yet'}
                                </small>
                            </div>
                            <div className={stat}>
                                <dt className={amountLabel}>Average lateness</dt>
                                <dd className={amountValue}>
                                    {punctuality.late ? `${punctuality.average_late} min` : '—'}
                                </dd>
                                <small className={statNote}>{plural(punctuality.late, 'late arrival')}</small>
                            </div>
                            <div className={stat}>
                                <dt className={amountLabel}>Tasks completed</dt>
                                <dd className={amountValue}>{performance.recent}</dd>
                                <small className={statNote}>in the last 30 days</small>
                            </div>
                            <div className={stat}>
                                <dt className={amountLabel}>Delivered on time</dt>
                                <dd className={amountValue}>{delivered ?? '—'}</dd>
                                <small className={statNote}>
                                    {performance.due
                                        ? `${performance.due_on_time} of ${performance.due} dated tasks`
                                        : 'No dated tasks yet'}
                                </small>
                            </div>
                        </dl>

                        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4 max-[900px]:grid-cols-[minmax(0,1fr)]">
                            <div className="col-span-full">
                                <ShareBar
                                    title="How shifts went"
                                    hint={`Every published shift in the last ${punctuality.days} days.`}
                                    empty="No published shifts in this period."
                                    shares={[
                                        {
                                            key: 'on_time',
                                            label: 'On time',
                                            count: punctuality.on_time,
                                            icon: <Check size={12} weight="bold" />,
                                        },
                                        {
                                            key: 'late',
                                            label: 'Late',
                                            count: punctuality.late,
                                            icon: <Clock size={12} weight="bold" />,
                                        },
                                        {
                                            key: 'absent',
                                            label: 'Absent',
                                            count: punctuality.absent,
                                            icon: <X size={12} weight="bold" />,
                                        },
                                        {
                                            key: 'leave',
                                            label: 'On leave',
                                            count: punctuality.on_leave,
                                            icon: <Sun size={12} weight="bold" />,
                                        },
                                    ]}
                                />
                            </div>
                            <div className="col-span-full">
                                <ColumnChart
                                    title="Minutes late, shift by shift"
                                    hint="First punch of the day against the shift start. A dot marks a shift with no punch."
                                    unit="min late"
                                    reference={{ value: 5, label: 'On time up to 5 min' }}
                                    empty="No published shifts in this period."
                                    columns={shifts
                                        .filter((day) => day.status !== 'upcoming')
                                        .map((day) => ({
                                            label: formatDay(day.work_date, false).replace(/^\w+, /, ''),
                                            value: day.late_minutes,
                                            muted: !day.punched_in_at,
                                            tip: `${formatDay(day.work_date, false)} · ${
                                                day.punched_in_at
                                                    ? day.late_minutes
                                                        ? `${day.late_minutes} min late`
                                                        : 'on time'
                                                    : statusLabel[day.status]
                                            }`,
                                        }))}
                                />
                            </div>
                            <ColumnChart
                                title="Hours worked per week"
                                hint="Finished punches, breaks taken out. Last 12 weeks."
                                unit="h"
                                empty="No finished punches in the last 12 weeks."
                                columns={punctuality.hours.map((week) => ({
                                    label: formatCalendarDate(week.week, calendar, { day: 'numeric', month: 'short' }),
                                    value: week.value,
                                    tip: `Week of ${formatCalendarDate(week.week, calendar, { day: 'numeric', month: 'short' })} · ${week.value} h`,
                                }))}
                            />
                            <ColumnChart
                                title="Tasks completed per week"
                                hint={`Assigned to ${employee.name} across the organization. Last 12 weeks.`}
                                unit="tasks"
                                empty="No tasks completed in the last 12 weeks."
                                columns={performance.weekly.map((week) => ({
                                    label: formatCalendarDate(week.week, calendar, { day: 'numeric', month: 'short' }),
                                    value: week.value,
                                    tip: `Week of ${formatCalendarDate(week.week, calendar, { day: 'numeric', month: 'short' })} · ${plural(week.value, 'task')}`,
                                }))}
                            />
                        </div>
                        <section className={card}>
                            <SectionHead
                                title="Task load"
                                hint={`Tasks assigned to ${employee.name} across ${organization.name}’s branches.`}
                            />
                            <dl className={amountsFour}>
                                <div className={amount}>
                                    <dt className={amountLabel}>Open</dt>
                                    <dd className={amountValue}>{performance.open}</dd>
                                </div>
                                <div className={amount}>
                                    <dt className={amountLabel}>Overdue</dt>
                                    <dd className={amountValue}>{performance.overdue}</dd>
                                </div>
                                <div className={amount}>
                                    <dt className={amountLabel}>Completed, all time</dt>
                                    <dd className={amountValue}>{performance.completed}</dd>
                                </div>
                                <div className={amount}>
                                    <dt className={amountLabel}>Completed, last 30 days</dt>
                                    <dd className={amountValue}>{performance.recent}</dd>
                                </div>
                            </dl>
                        </section>
                    </>
                )}
                {tab === 'attendance' && (
                    <>
                        <section className={card}>
                            <SectionHead
                                title="Shift log"
                                hint={`First punch of the day against the shift start, over the last ${punctuality.days} days. Up to 5 minutes counts as on time. Times are in UTC.`}
                            />
                            <p className="mt-[7px] mb-3 text-[14px] leading-[1.55] text-ink-2">
                                Punched in on <b>{plural(punctuality.days_punched, 'day')}</b> ·{' '}
                                <b>{punctuality.absent}</b> absent · <b>{punctuality.on_leave}</b> on approved leave
                            </p>
                            {punctuality.recent.length === 0 ? (
                                <p className={cardEmptyNote}>
                                    No published shifts in this period, so there is nothing to compare.
                                </p>
                            ) : (
                                <div className={tableWrap}>
                                    <table className={cn(table, '[&_:is(td,th)]:whitespace-nowrap')}>
                                        <thead>
                                            <tr>
                                                <th>Day</th>
                                                <th>Shift</th>
                                                <th>Punched in</th>
                                                <th>Result</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {punctuality.recent.map((day) => (
                                                <tr key={day.work_date + day.shift}>
                                                    <td>{formatDay(day.work_date)}</td>
                                                    <td>
                                                        {day.shift} · {day.starts_at}
                                                    </td>
                                                    <td>{day.punched_in_at ? clock(day.punched_in_at) : '—'}</td>
                                                    <td>
                                                        <span className={badge(tone(day.status))}>
                                                            {statusLabel[day.status]}
                                                            {day.status === 'late' && ` · ${day.late_minutes} min`}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                        <section className={card}>
                            <SectionHead title="Leave" hint="The latest leave requests and where they stand." />
                            {leave.length === 0 ? (
                                <p className={cardEmptyNote}>No leave requested yet.</p>
                            ) : (
                                <div className={tableWrap}>
                                    <table className={cn(table, '[&_:is(td,th)]:whitespace-nowrap')}>
                                        <thead>
                                            <tr>
                                                <th>Type</th>
                                                <th>From</th>
                                                <th>To</th>
                                                <th>Days</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {leave.map((request) => (
                                                <tr key={request.id}>
                                                    <td>{request.policy}</td>
                                                    <td>{formatDay(request.starts_on)}</td>
                                                    <td>{formatDay(request.ends_on)}</td>
                                                    <td>{request.days}</td>
                                                    <td>
                                                        <span
                                                            className={badge(
                                                                request.status === 'approved'
                                                                    ? 'good'
                                                                    : request.status === 'pending'
                                                                      ? 'draft'
                                                                      : undefined,
                                                            )}
                                                        >
                                                            {request.status[0].toUpperCase() + request.status.slice(1)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </>
                )}
                {tab === 'salary' && (
                    <Salaries
                        base={base}
                        salaries={salaries}
                        members={[member]}
                        rules={payrollRules}
                        admin={finance}
                        only={employee.id}
                        query={back('salary')}
                    />
                )}
                {tab === 'contracts' && (
                    <Documents
                        base={base}
                        documents={documents}
                        members={[member]}
                        admin={admin}
                        employeeName={() => employee.name}
                        kinds={['contract']}
                        only={employee.id}
                        query={back('contracts')}
                    />
                )}
            </div>
        </TeamLayout>
    );
}

function rate(part: number, whole: number) {
    return whole ? `${Math.round((part / whole) * 100)}%` : null;
}

function plural(count: number, noun: string) {
    return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function tone(status: ShiftDay['status']) {
    if (status === 'on_time') return 'good';
    if (status === 'late' || status === 'absent') return 'draft';
    return undefined;
}
