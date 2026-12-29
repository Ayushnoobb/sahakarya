import { Head, router } from '@inertiajs/react';
import {
    ArrowRight,
    Bank,
    Receipt,
    CalendarDots,
    Clock,
    Files,
    HandCoins,
    Money,
    Sun,
    UsersThree,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import Documents, { type Document } from '@/components/pages/hr/Documents';
import Payroll, { type PayrollEntry } from '@/components/pages/hr/Payroll';
import type { Salary } from '@/components/pages/hr/Salaries';
import Payments, { type Payment } from '@/components/pages/hr/Payments';
import { HRForm, inlineForm, pill, type Member } from '@/components/pages/hr/HRForm';
import { today, useHRDates } from '@/components/pages/hr/format';
import Leave, { type Balance, type LeavePolicy, type LeaveRequest } from '@/components/pages/hr/Leave';
import Attendance, {
    type Adjustment,
    type AttendanceBreak,
    type AttendanceEntry,
} from '@/components/pages/hr/Attendance';
import { Schedule, type RosterEntry, type Shift } from '@/components/pages/hr/Schedule';
import TeamLayout from '@/layouts/TeamLayout';
import { buttonPrimary, pageHeading, panel, panelEmpty } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Organization } from '@/types/teams';

// Guests never see primary actions in a page heading or an empty panel.
const enableButton = cn(pill, buttonPrimary, '[.is-guest_&]:hidden!');
const tabButton =
    'inline-flex shrink-0 items-center gap-2 rounded-[13px] px-[15px] py-[9px] text-[13.5px] font-semibold text-ink-2 transition-[background,color] duration-150 ease-[ease] hover:bg-surface-2 aria-selected:bg-ink aria-selected:text-surface aria-selected:hover:bg-ink';
const attentionButton =
    'inline-flex items-center gap-[10px] rounded-[16px] border border-line bg-surface px-[14px] py-[10px] text-left text-[13.5px] text-ink-2 transition-[border-color,transform] duration-150 ease-[ease] hover:border-ink-3 hover:[transform:translateY(-1px)]';
const attentionText = 'flex flex-col leading-[1.35]';

type HRProps = {
    organization: Organization;
    owner: boolean;
    admin: boolean;
    finance: boolean;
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
    section?: string;
    requests?: LeaveRequest[];
    documents?: Document[];
    payroll?: PayrollEntry[];
    salaries?: Salary[];
    payments?: Payment[];
};

export default function HR({
    organization,
    section,
    owner,
    admin,
    finance,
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
    salaries = [],
    payments = [],
}: HRProps) {
    const { formatDay } = useHRDates();
    const base = '/organizations/' + organization.id + '/hr';

    const names = new Map(members.map((member) => [member.id, member.name]));
    const employeeName = (id: number) => names.get(id) ?? 'Employee';
    const others = <T extends { member_id: number; status: string }>(items: T[]) =>
        items.filter((item) => item.status === 'pending' && item.member_id !== memberId).length;
    const leaveToReview = admin ? others(requests) : 0;
    const adjustmentsToReview = admin ? others(attendanceAdjustments) : 0;
    const draftShifts = admin ? roster.filter((entry) => !entry.published).length : 0;
    const draftPayslips = finance ? payroll.filter((entry) => !entry.published_at).length : 0;
    const tabs = [
        { id: 'schedule', label: 'Schedule', icon: CalendarDots, count: draftShifts },
        { id: 'attendance', label: 'Attendance', icon: Clock, count: adjustmentsToReview },
        { id: 'leave', label: 'Leave', icon: Sun, count: leaveToReview },
        { id: 'payroll', label: 'Payroll', icon: Money, count: draftPayslips },
        { id: 'advances', label: 'Advances', icon: HandCoins, count: 0 },
        { id: 'loans', label: 'Loans', icon: Bank, count: 0 },
        { id: 'reimbursements', label: 'Reimbursements', icon: Receipt, count: 0 },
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

    const [hashTab, setHashTab] = useState('attendance');
    const tab = section || hashTab;
    const open = (id: string) => {
        if (['schedule', 'loans', 'reimbursements'].includes(id)) {
            if (section !== id) router.visit(base + '/' + id);
        } else if (section) {
            router.visit(base + '#' + id);
        } else {
            window.location.hash = id;
        }
    };
    useEffect(() => {
        if (section) return;
        const sync = () => {
            const wanted = window.location.hash.slice(1);
            if (['schedule', 'loans', 'reimbursements'].includes(wanted)) {
                router.visit(base + '/' + wanted, { replace: true });
                return;
            }
            setHashTab(tabs.some((item) => item.id === wanted) ? wanted : 'attendance');
        };
        sync();
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, [admin, base, section]);
    return (
        <TeamLayout>
            <Head title={organization.name + (section === 'schedule' ? ' · Schedule' : ' · HR')} />
            <div className="grid gap-[18px]">
                <header className={cn(pageHeading, 'mb-0')}>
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
                    <div className="flex flex-wrap items-center gap-2">
                        {memberId !== 0 && organization.hr_enabled && (
                            <span className="inline-flex items-center gap-[7px] rounded-full border border-line bg-surface px-3 py-[7px] text-[12.5px] font-semibold text-ink-2">
                                <i
                                    aria-hidden="true"
                                    className={cn(
                                        'h-2 w-2 rounded-full bg-[#8b90a3]',
                                        clockedIn && 'bg-[#22c55e] shadow-[0_0_0_4px_#22c55e33]',
                                    )}
                                />
                                {onBreak ? 'On break' : clockedIn ? 'Clocked in' : 'Not clocked in'}
                            </span>
                        )}
                        {owner && !organization.hr_enabled && (
                            <HRForm
                                action={base + '/settings'}
                                method="patch"
                                label="Enable HR"
                                className={inlineForm}
                                buttonClassName={cn(enableButton, 'max-[760px]:text-[11px]')}
                            >
                                <input type="hidden" name="enabled" value="on" />
                            </HRForm>
                        )}
                    </div>
                </header>
                {!organization.hr_enabled ? (
                    <div className={cn(panelEmpty, panel)}>
                        <UsersThree size={28} />
                        <h3>{owner ? 'Set up HR for this organization' : 'HR is not enabled yet'}</h3>
                        <p>
                            {owner
                                ? 'Turn it on to invite employees, plan shifts, track attendance, approve leave and run payroll.'
                                : 'Ask the organization owner to enable it.'}
                        </p>
                        {owner && (
                            <HRForm
                                action={base + '/settings'}
                                method="patch"
                                label="Enable HR"
                                className={cn(inlineForm, 'mt-[14px]')}
                                buttonClassName={enableButton}
                            >
                                <input type="hidden" name="enabled" value="on" />
                            </HRForm>
                        )}
                    </div>
                ) : (
                    <>
                        {(attention.length > 0 || nextShift) && (
                            <div className="flex flex-wrap gap-[10px]">
                                {nextShift && (
                                    <button type="button" className={attentionButton} onClick={() => open('schedule')}>
                                        <CalendarDots size={18} aria-hidden="true" />
                                        <span className={attentionText}>
                                            <b className="text-[12px] font-[650] text-ink">Your next shift</b>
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
                                        className={cn(
                                            attentionButton,
                                            'border-transparent bg-warn-tint font-semibold text-warn-ink',
                                        )}
                                        onClick={() => open(item.tab)}
                                    >
                                        <strong className="grid h-[26px] min-w-[26px] place-items-center rounded-full bg-warn-ink px-[7px] text-[13px] text-surface">
                                            {item.count}
                                        </strong>
                                        <span className={attentionText}>{item.count === 1 ? item.one : item.many}</span>
                                        <ArrowRight size={14} aria-hidden="true" />
                                    </button>
                                ))}
                            </div>
                        )}
                        <div
                            className="flex gap-1 overflow-x-auto rounded-[18px] border border-line bg-surface p-[5px] [scrollbar-width:none] min-[861px]:hidden"
                            role="tablist"
                            aria-label="HR sections"
                        >
                            {tabs.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    id={`hr-tab-${item.id}`}
                                    className={tabButton}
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
                                        <span
                                            aria-label={`${item.count} need attention`}
                                            className={cn(
                                                'rounded-full px-[7px] py-px text-[11.5px]',
                                                tab === item.id
                                                    ? 'bg-[color-mix(in_srgb,currentColor_16%,transparent)]'
                                                    : 'bg-warn-tint text-warn-ink',
                                            )}
                                        >
                                            {item.count}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                        <div
                            className="grid animate-[sk-rise_0.3s_var(--ease-out)] grid-cols-[minmax(0,1fr)] gap-4"
                            id="hr-panel"
                            role="tabpanel"
                            aria-labelledby={`hr-tab-${tab}`}
                        >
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
                                    <Payroll
                                        base={base}

                                        entries={payroll}
                                        salaries={salaries}
                                        members={members}
                                        admin={finance}
                                    />
                                    <Payments
                                        kind="salary"

                                        base={base}
                                        payments={payments}
                                        payroll={payroll}
                                        members={members}
                                        admin={finance}
                                        employeeName={employeeName}
                                    />
                                </>
                            )}
                            {tab === 'advances' && (
                                <Payments
                                    kind="advance"

                                    base={base}
                                    payments={payments}
                                    members={members}
                                    admin={finance}
                                    employeeName={employeeName}
                                />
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
