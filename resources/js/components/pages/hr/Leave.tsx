import { Plus } from '@phosphor-icons/react';
import {
    Field,
    FormDialog,
    HRForm,
    SectionHead,
    actions,
    badge,
    card,
    cardEmptyNote,
    figure,
    figureUnit,
    record,
    recordHead,
    records,
    who,
    whoDetail,
} from './HRForm';
import { formatRange, today } from './format';

export type LeavePolicy = {
    id: number;
    name: string;
    year: number;
    allowance: number;
    carryover_limit: number;
    allowance_period: 'month' | 'year';
    deduct_excess: boolean;
};
export type Balance = {
    policy_id: number;
    allowance: number;
    carryover: number;
    approved: number;
    pending: number;
    remaining: number;
    month?: string;
};
export type LeaveRequest = {
    id: number;
    member_id: number;
    policy_id: number;
    starts_on: string;
    ends_on: string;
    days: number;
    status: 'pending' | 'approved' | 'rejected' | 'cancelled';
};

// Three pastel tones in rotation; in dark mode each becomes a tinted surface with a matching hairline.
const balanceCard = [
    'grid gap-[6px] rounded-[24px] bg-[#dff3a9] px-[22px] py-5 text-[#15161a]',
    'nth-[3n+2]:bg-[#cdeefb] nth-[3n]:bg-[#ffe9a8]',
    "[:root[data-theme='dark']_&]:bg-[color-mix(in_srgb,#c8ea6e_12%,var(--surface))] [:root[data-theme='dark']_&]:text-ink",
    "[:root[data-theme='dark']_&]:shadow-[inset_0_0_0_1px_color-mix(in_srgb,#c8ea6e_24%,transparent)]",
    "[:root[data-theme='dark']_&:nth-child(3n+2)]:bg-[color-mix(in_srgb,#7fd8f7_12%,var(--surface))]",
    "[:root[data-theme='dark']_&:nth-child(3n+2)]:shadow-[inset_0_0_0_1px_color-mix(in_srgb,#7fd8f7_24%,transparent)]",
    "[:root[data-theme='dark']_&:nth-child(3n)]:bg-[color-mix(in_srgb,#ffd56b_12%,var(--surface))]",
    "[:root[data-theme='dark']_&:nth-child(3n)]:shadow-[inset_0_0_0_1px_color-mix(in_srgb,#ffd56b_24%,transparent)]",
].join(' ');

export default function Leave({
    base,
    policies,
    balances,
    requests,
    admin,
    memberId,
    employeeName,
}: {
    base: string;
    policies: LeavePolicy[];
    balances: Balance[];
    requests: LeaveRequest[];
    admin: boolean;
    memberId: number;
    employeeName: (id: number) => string;
}) {
    const labels = new Map(policies.map((policy) => [policy.id, policy.name + ' · ' + policy.year]));
    const sorted = [...requests].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
    const canRequest = memberId !== 0 && policies.length > 0;
    return (
        <>
            {balances.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[14px]">
                    {balances.map((balance) => (
                        <article key={balance.policy_id} className={balanceCard}>
                            <span className="text-[13.5px] font-semibold">
                                {labels.get(balance.policy_id)}
                                {balance.month && ' · ' + balance.month}
                            </span>
                            <strong className="flex items-baseline gap-2 text-[48px] leading-none font-[650] tracking-[-0.04em]">
                                {Math.max(0, balance.remaining)}
                                <small className="text-[13px] font-semibold tracking-normal">days left</small>
                            </strong>
                            <p className="text-[12.5px] opacity-75">
                                {balance.approved} approved · {balance.pending} pending · {balance.carryover} carried
                                over
                            </p>
                            {balance.remaining < 0 && (
                                <p className="my-2 text-[12.5px] leading-[1.6] text-danger-ink opacity-75">
                                    {-balance.remaining} beyond allowance, including pending requests
                                </p>
                            )}
                        </article>
                    ))}
                </div>
            )}
            <section className={card}>
                <SectionHead
                    title="Leave requests"
                    hint="Leave is counted in calendar days. Unused allowance can carry into the next year, up to the policy limit."
                >
                    {canRequest && (
                        <FormDialog
                            primary
                            trigger={
                                <>
                                    <Plus size={15} weight="bold" /> Request leave
                                </>
                            }
                            title="Request leave"
                            description="Your request goes to an HR admin for approval."
                            action={base + '/leave-requests'}
                            label="Send request"
                        >
                            <Field label="Leave type">
                                <select name="policy_id" required defaultValue="">
                                    <option value="" disabled>
                                        Select a leave type
                                    </option>
                                    {policies.map((policy) => (
                                        <option key={policy.id} value={policy.id}>
                                            {labels.get(policy.id)} · {policy.allowance} days per{' '}
                                            {policy.allowance_period}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="First day">
                                <input name="starts_on" type="date" min={today()} required />
                            </Field>
                            <Field label="Last day">
                                <input name="ends_on" type="date" min={today()} required />
                            </Field>
                        </FormDialog>
                    )}
                </SectionHead>
                {memberId !== 0 && policies.length === 0 && (
                    <p className={cardEmptyNote}>
                        {admin
                            ? 'Add a leave policy below before anyone can request leave.'
                            : 'No leave policies have been set up yet.'}
                    </p>
                )}
                {requests.length === 0 && policies.length > 0 && (
                    <p className={cardEmptyNote}>No leave requests yet.</p>
                )}
                <div className={records}>
                    {sorted.map((request) => {
                        const action = base + '/leave-requests/' + request.id;
                        return (
                            <article className={record} key={request.id}>
                                <header className={recordHead}>
                                    <span className={who}>
                                        <strong>{employeeName(request.member_id)}</strong>
                                        <small className={whoDetail}>
                                            {labels.get(request.policy_id)} ·{' '}
                                            {formatRange(request.starts_on, request.ends_on)}
                                        </small>
                                    </span>
                                    <span className={figure}>
                                        {request.days}
                                        <small className={figureUnit}>{request.days === 1 ? 'day' : 'days'}</small>
                                    </span>
                                    <span className={badge(request.status)}>{request.status}</span>
                                </header>
                                <div className={actions}>
                                    {admin && request.member_id !== memberId && request.status === 'pending' && (
                                        <>
                                            <HRForm action={action} method="patch" label="Approve">
                                                <input type="hidden" name="status" value="approved" />
                                            </HRForm>
                                            <HRForm action={action} method="patch" label="Reject">
                                                <input type="hidden" name="status" value="rejected" />
                                            </HRForm>
                                        </>
                                    )}
                                    {((request.status === 'pending' && (admin || request.member_id === memberId)) ||
                                        (request.status === 'approved' && admin)) && (
                                        <HRForm action={action} method="patch" label="Cancel leave">
                                            <input type="hidden" name="status" value="cancelled" />
                                        </HRForm>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>
            {admin && (
                <section className={card}>
                    <SectionHead
                        title="Leave policies"
                        hint="The leave types people can request and how many days each allows."
                    >
                        <FormDialog
                            wide
                            trigger={
                                <>
                                    <Plus size={15} weight="bold" /> New policy
                                </>
                            }
                            title="New leave policy"
                            description="Define a leave type and its allowance."
                            action={base + '/leave-policies'}
                            label="Add leave policy"
                        >
                            <Field label="Leave type">
                                <input name="name" required maxLength={100} placeholder="e.g. Annual leave" />
                            </Field>
                            <Field label="Calendar year">
                                <input
                                    name="year"
                                    type="number"
                                    min={2000}
                                    max={9999}
                                    defaultValue={today().slice(0, 4)}
                                    required
                                />
                            </Field>
                            <Field label="Allowance resets">
                                <select name="allowance_period" defaultValue="year">
                                    <option value="year">Each calendar year</option>
                                    <option value="month">Each calendar month</option>
                                </select>
                            </Field>
                            <Field label="Days per allowance period">
                                <input name="allowance" type="number" min={0} max={366} required />
                            </Field>
                            <Field label="Carryover limit (0 disables it)">
                                <input
                                    name="carryover_limit"
                                    type="number"
                                    min={0}
                                    max={366}
                                    defaultValue={0}
                                    required
                                />
                            </Field>
                            <Field label="Requests beyond the allowance">
                                <select name="deduct_excess" defaultValue="">
                                    <option value="">Block them</option>
                                    <option value="yes">Allow and deduct from payroll</option>
                                </select>
                            </Field>
                        </FormDialog>
                    </SectionHead>
                    {policies.length === 0 && <p className={cardEmptyNote}>No leave policies yet.</p>}
                    <div className={records}>
                        {policies.map((policy) => (
                            <article key={policy.id} className={record}>
                                <header className={recordHead}>
                                    <span className={who}>
                                        <strong>{labels.get(policy.id)}</strong>
                                        <small className={whoDetail}>
                                            {policy.allowance} days per {policy.allowance_period}
                                            {policy.deduct_excess
                                                ? ' · excess allowed, deducted from payroll'
                                                : ' · excess blocked'}
                                        </small>
                                    </span>
                                    <HRForm
                                        action={base + '/leave-policies/' + policy.id}
                                        method="patch"
                                        label={policy.deduct_excess ? 'Block excess leave' : 'Allow excess leave'}
                                    >
                                        <input
                                            name="deduct_excess"
                                            type="hidden"
                                            value={policy.deduct_excess ? 'no' : 'yes'}
                                        />
                                    </HRForm>
                                </header>
                            </article>
                        ))}
                    </div>
                </section>
            )}
        </>
    );
}
