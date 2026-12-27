import { Head, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarDots,
    Check,
    Clock,
    Copy,
    Files,
    Money,
    Sun,
    UserPlus,
    UsersThree,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import Documents, { type Document } from '@/components/pages/hr/Documents';
import Payroll, { type PayrollEntry } from '@/components/pages/hr/Payroll';
import Payments, { type Payment } from '@/components/pages/hr/Payments';
import { Field, FormDialog, HRForm, SectionHead, type Member } from '@/components/pages/hr/HRForm';
import { formatDay, today } from '@/components/pages/hr/format';
import Leave, { type Balance, type LeavePolicy, type LeaveRequest } from '@/components/pages/hr/Leave';
import Attendance, {
    type Adjustment,
    type AttendanceBreak,
    type AttendanceEntry,
} from '@/components/pages/hr/Attendance';
import { Schedule, type RosterEntry, type Shift } from '@/components/pages/hr/Schedule';
import TeamLayout from '@/layouts/TeamLayout';
import type { Organization } from '@/types/teams';

type HRProps = {
    organization: Organization;
    owner: boolean;
    admin: boolean;
    memberId: number;
    clockedIn?: boolean;
    onBreak?: boolean;
    canPunch?: boolean;
    members?: Member[];
    shifts?: Shift[];
    roster?: RosterEntry[];
    attendance?: AttendanceEntry[];
    attendanceBreaks?: AttendanceBreak[];
    attendanceAdjustments?: Adjustment[];
    attendanceNetworks?: string[] | null;
    attendanceClientIP?: string;
    policies?: LeavePolicy[];
    balances?: Balance[];
    requests?: LeaveRequest[];
    documents?: Document[];
    payroll?: PayrollEntry[];
    payments?: Payment[];
};

export default function HR({
    organization,
    owner,
    admin,
    memberId,
    clockedIn = false,
    onBreak = false,
    canPunch = true,
    members = [],
    shifts = [],
    roster = [],
    attendance = [],
    attendanceBreaks = [],
    attendanceAdjustments = [],
    attendanceNetworks,
    attendanceClientIP,
    policies = [],
    balances = [],
    requests = [],
    documents = [],
    payroll = [],
    payments = [],
}: HRProps) {
    const base = '/organizations/' + organization.id + '/hr';
    const names = new Map(members.map((member) => [member.id, member.name]));
    const employeeName = (id: number) => names.get(id) ?? 'Employee';
    const invitation = usePage().flash.hrInvitation;
    const others = <T extends { member_id: number; status: string }>(items: T[]) =>
        items.filter((item) => item.status === 'pending' && item.member_id !== memberId).length;
    const leaveToReview = admin ? others(requests) : 0;
    const adjustmentsToReview = admin ? others(attendanceAdjustments) : 0;
    const draftShifts = admin ? roster.filter((entry) => !entry.published).length : 0;
    const draftPayslips = admin ? payroll.filter((entry) => !entry.published_at).length : 0;
    const tabs = [
        ...(admin ? [{ id: 'people', label: 'Employees', icon: UsersThree, count: 0 }] : []),
        { id: 'schedule', label: 'Schedule', icon: CalendarDots, count: draftShifts },
        { id: 'attendance', label: 'Attendance', icon: Clock, count: adjustmentsToReview },
        { id: 'leave', label: 'Leave', icon: Sun, count: leaveToReview },
        { id: 'payroll', label: 'Payroll', icon: Money, count: draftPayslips },
        { id: 'documents', label: 'Documents', icon: Files, count: 0 },
    ];
    const attention = [
        { tab: 'leave', count: leaveToReview, one: 'leave request to review', many: 'leave requests to review' },
        {
            tab: 'attendance',
            count: adjustmentsToReview,
            one: 'attendance adjustment to review',
            many: 'attendance adjustments to review',
        },
        { tab: 'schedule', count: draftShifts, one: 'draft shift to publish', many: 'draft shifts to publish' },
        { tab: 'payroll', count: draftPayslips, one: 'payslip draft to publish', many: 'payslip drafts to publish' },
    ].filter((item) => item.count > 0);
    const now = today();
    const nextShift = roster
        .filter((entry) => entry.member_id === memberId && entry.published && entry.work_date >= now)
        .sort((a, b) => a.work_date.localeCompare(b.work_date))[0];
    const nextShiftTemplate = shifts.find((shift) => shift.id === nextShift?.shift_id);

    const [tab, setTab] = useState(admin ? 'people' : 'attendance');
    const [copied, setCopied] = useState(false);
    const open = (id: string) => {
        window.location.hash = id;
    };
    // The section lives in the URL hash: the sidebar links to it, and a reload or shared link lands on it.
    useEffect(() => {
        const sync = () => {
            const wanted = window.location.hash.slice(1);
            setTab(tabs.some((item) => item.id === wanted) ? wanted : admin ? 'people' : 'attendance');
        };
        sync();
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, [admin]);
    return (
        <TeamLayout>
            <Head title={organization.name + ' · HR'} />
            <div className="sk-hr">
                <header className="ts-page-heading sk-hr-heading">
                    <div>
                        <h1>
                            {organization.hr_enabled ? (tabs.find((item) => item.id === tab)?.label ?? 'HR') : 'HR'}
                        </h1>
                        <p>
                            {organization.name} ·{' '}
                            {admin
                                ? 'You manage people, shifts, leave and pay.'
                                : 'Your shifts, attendance, leave and pay.'}
                        </p>
                    </div>
                    <div className="sk-hr-hero-side">
                        {memberId !== 0 && organization.hr_enabled && (
                            <span className={`sk-hr-state${clockedIn ? ' is-on' : ''}`}>
                                <i aria-hidden="true" />
                                {onBreak ? 'On break' : clockedIn ? 'Clocked in' : 'Not clocked in'}
                            </span>
                        )}
                        {owner && !organization.hr_enabled && (
                            <HRForm action={base + '/settings'} method="patch" label="Enable HR">
                                <input type="hidden" name="enabled" value="on" />
                            </HRForm>
                        )}
                        {owner && organization.hr_enabled && (
                            <FormDialog
                                danger
                                trigger="Disable HR"
                                title="Disable HR?"
                                description="Employees lose access to shifts, attendance, leave and pay until you enable it again. Nothing is deleted."
                                action={base + '/settings'}
                                method="patch"
                                label="Disable HR"
                            >
                                <input type="hidden" name="enabled" value="off" />
                            </FormDialog>
                        )}
                    </div>
                </header>
                {!organization.hr_enabled ? (
                    <div className="sk-panel sk-panel-empty">
                        <UsersThree size={28} />
                        <h3>{owner ? 'Set up HR for this organization' : 'HR is not enabled yet'}</h3>
                        <p>
                            {owner
                                ? 'Turn it on to invite employees, plan shifts, track attendance, approve leave and run payroll.'
                                : 'Ask the organization owner to enable it.'}
                        </p>
                        {owner && (
                            <HRForm action={base + '/settings'} method="patch" label="Enable HR">
                                <input type="hidden" name="enabled" value="on" />
                            </HRForm>
                        )}
                    </div>
                ) : (
                    <>
                        {(attention.length > 0 || nextShift) && (
                            <div className="sk-hr-attention">
                                {nextShift && (
                                    <button type="button" onClick={() => open('schedule')}>
                                        <CalendarDots size={18} aria-hidden="true" />
                                        <span>
                                            <b>Your next shift</b>
                                            {nextShift.work_date === now
                                                ? 'Today'
                                                : formatDay(nextShift.work_date, false)}
                                            {nextShiftTemplate &&
                                                ` · ${nextShiftTemplate.name} ${nextShiftTemplate.starts_at}–${nextShiftTemplate.ends_at}`}
                                        </span>
                                        <ArrowRight size={14} aria-hidden="true" />
                                    </button>
                                )}
                                {attention.map((item) => (
                                    <button
                                        type="button"
                                        key={item.tab}
                                        className="is-todo"
                                        onClick={() => open(item.tab)}
                                    >
                                        <strong>{item.count}</strong>
                                        <span>{item.count === 1 ? item.one : item.many}</span>
                                        <ArrowRight size={14} aria-hidden="true" />
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className="sk-hr-tabs" role="tablist" aria-label="HR sections">
                            {tabs.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    id={`hr-tab-${item.id}`}
                                    aria-selected={tab === item.id}
                                    aria-controls="hr-panel"
                                    onClick={(event) => {
                                        open(item.id);
                                        event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
                                    }}
                                >
                                    <item.icon size={17} aria-hidden="true" />
                                    {item.label}
                                    {item.count > 0 && (
                                        <span aria-label={`${item.count} need attention`}>{item.count}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                        <div className="sk-hr-panel" id="hr-panel" role="tabpanel" aria-labelledby={`hr-tab-${tab}`}>
                            {tab === 'people' && admin && (
                                <section className="ts-onboarding-form">
                                    <SectionHead
                                        title="Employees"
                                        hint={`${members.filter((member) => member.active).length} active ${members.filter((member) => member.active).length === 1 ? 'person' : 'people'} in ${organization.name}.`}
                                    >
                                        {owner && (
                                            <FormDialog
                                                primary
                                                trigger={
                                                    <>
                                                        <UserPlus size={15} weight="bold" /> Invite employee
                                                    </>
                                                }
                                                title="Invite an employee"
                                                description="They need a Sahakarya account with this email. You get a one-time link to send them."
                                                action={base + '/members'}
                                                label="Create invitation"
                                            >
                                                <Field label="Account email">
                                                    <input
                                                        name="email"
                                                        type="email"
                                                        placeholder="name@company.com"
                                                        required
                                                    />
                                                </Field>
                                                <Field label="Role">
                                                    <select name="role">
                                                        <option value="employee">Employee</option>
                                                        <option value="hr_admin">HR admin</option>
                                                    </select>
                                                </Field>
                                                <Field label="Job title">
                                                    <input name="job_title" maxLength={100} placeholder="Optional" />
                                                </Field>
                                            </FormDialog>
                                        )}
                                    </SectionHead>
                                    {typeof invitation === 'string' && (
                                        <div className="sk-hr-invite" role="status">
                                            <div>
                                                <b>Invitation ready</b>
                                                <span>
                                                    Send this one-time link to the employee. It is shown only now.
                                                </span>
                                            </div>
                                            <input
                                                readOnly
                                                aria-label="Invitation link"
                                                value={invitation}
                                                onFocus={(event) => event.currentTarget.select()}
                                            />
                                            <button
                                                type="button"
                                                className="ts-button ts-primary"
                                                onClick={() =>
                                                    void navigator.clipboard.writeText(invitation).then(() => {
                                                        setCopied(true);
                                                        window.setTimeout(() => setCopied(false), 2000);
                                                    })
                                                }
                                            >
                                                {copied ? <Check size={15} weight="bold" /> : <Copy size={15} />}
                                                {copied ? 'Copied' : 'Copy link'}
                                            </button>
                                        </div>
                                    )}
                                    <div className="ts-table-wrap">
                                        <table className="ts-table">
                                            <thead>
                                                <tr>
                                                    <th>Name</th>
                                                    <th>Job title</th>
                                                    <th>Role</th>
                                                    <th>Status</th>
                                                    {owner && <th aria-label="Actions" />}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {members.map((member) => (
                                                    <tr key={member.id}>
                                                        <td>
                                                            <div className="ts-person">
                                                                <Avatar name={member.name} />
                                                                <div>
                                                                    <strong>{member.name}</strong>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>{member.job_title || '—'}</td>
                                                        <td>
                                                            <span
                                                                className={
                                                                    member.role === 'hr_admin'
                                                                        ? 'ts-role ts-owner'
                                                                        : 'ts-role'
                                                                }
                                                            >
                                                                {member.role === 'hr_admin' ? 'HR admin' : 'Employee'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span
                                                                className={`sk-hr-badge${member.active ? ' is-good' : ''}`}
                                                            >
                                                                {member.active ? 'Active' : 'Inactive'}
                                                            </span>
                                                        </td>
                                                        {owner && (
                                                            <td>
                                                                {member.active && (
                                                                    <FormDialog
                                                                        danger
                                                                        trigger="Revoke access"
                                                                        title={`Revoke access for ${member.name}?`}
                                                                        description="They can no longer open this HR workspace. Their records are kept."
                                                                        action={base + '/members/' + member.id}
                                                                        method="delete"
                                                                        label="Revoke access"
                                                                    />
                                                                )}
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            )}
                            {tab === 'schedule' && (
                                <Schedule
                                    base={base}
                                    shifts={shifts}
                                    roster={roster}
                                    members={members}
                                    admin={admin}
                                    employeeName={employeeName}
                                />
                            )}
                            {tab === 'attendance' && (
                                <Attendance
                                    base={base}
                                    entries={attendance}
                                    memberId={memberId}
                                    admin={admin}
                                    clockedIn={clockedIn}
                                    onBreak={onBreak}
                                    canPunch={canPunch}
                                    restricted={organization.restrict_attendance_ip}
                                    breaks={attendanceBreaks}
                                    adjustments={attendanceAdjustments}
                                    networks={attendanceNetworks ?? []}
                                    clientIP={attendanceClientIP}
                                    employeeName={employeeName}
                                />
                            )}
                            {tab === 'leave' && (
                                <Leave
                                    base={base}
                                    policies={policies}
                                    balances={balances}
                                    requests={requests}
                                    memberId={memberId}
                                    admin={admin}
                                    employeeName={employeeName}
                                />
                            )}
                            {tab === 'payroll' && (
                                <>
                                    <Payroll base={base} entries={payroll} members={members} admin={admin} />
                                    <Payments
                                        base={base}
                                        payments={payments}
                                        payroll={payroll}
                                        members={members}
                                        admin={admin}
                                        employeeName={employeeName}
                                    />
                                </>
                            )}
                            {tab === 'documents' && (
                                <Documents
                                    base={base}
                                    documents={documents}
                                    members={members}
                                    admin={admin}
                                    employeeName={employeeName}
                                />
                            )}
                        </div>
                    </>
                )}
            </div>
        </TeamLayout>
    );
}
