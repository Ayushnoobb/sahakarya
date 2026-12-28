import CalendarMonthInput from '@/components/ui/CalendarMonthInput';
import { PayItemFields, unitemized, type PayItem } from './PayItemFields';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import {
    actions,
    amount,
    amountLabel,
    amountNet,
    amountsFour,
    amountValue,
    badge,
    card,
    cardEmptyNote,
    EmployeeField,
    Field,
    fieldsetPair,
    FormDialog,
    prefillNote,
    record,
    recordHead,
    records,
    rowTrigger,
    SectionHead,
    summaryLink,
    who,
    whoDetail,
    type Member,
} from './HRForm';
import { cn } from '@/lib/utils';
import { useHRDates } from './format';
import { currencies, formatAmount, thisMonth } from './Payroll';

export type Salary = {
    id: number;
    member_id: number;
    effective_from: string;
    currency: (typeof currencies)[number];
    base_salary: number;
    allowances: number;
    allowance_items: PayItem[] | null;
    employee_ssf_rate: number;
    employer_ssf_rate: number;
    employee_pf_rate: number;
    employer_pf_rate: number;
    cit: number;
    breakdown: {
        base: number;
        allowances: number;
        gross: number;
        employee_ssf: number;
        employee_pf: number;
        cit: number;
        tax: number;
        net: number;
        employer_ssf: number;
        employer_pf: number;
        ctc: number;
    };
};

export type PayrollRules = {
    country: string;
    fiscal_year: string;
    currency: string;
    employee_ssf_rate: number;
    employer_ssf_rate: number;
    employee_pf_rate: number;
    employer_pf_rate: number;
};

/** The version in force for a month: versions arrive newest first for each employee. */
export function salaryFor(salaries: Salary[], memberId: number, period: string) {
    return salaries.find((salary) => salary.member_id === memberId && salary.effective_from <= period);
}

export default function Salaries({
    base,
    salaries,
    members,
    rules,
    admin,
    only,
    query = '',
}: {
    base: string;
    salaries: Salary[];
    members: Member[];
    rules?: PayrollRules;
    admin: boolean;
    /** Fix the section to one employee, and where saves return to. */
    only?: number;
    query?: string;
}) {
    const { formatMonth } = useHRDates();
    const action = base + '/salaries';
    const month = thisMonth();
    const staff = members.filter((member) => member.active);
    const withSalary = staff.filter((member) => salaries.some((salary) => salary.member_id === member.id));
    const without = staff.filter((member) => !withSalary.includes(member));
    if (!admin && withSalary.length === 0) return null;
    const single = !!only;

    return (
        <section className={card}>
            <SectionHead
                title={single ? 'Salary' : admin ? 'Salaries' : 'Your salary'}
                hint={
                    single
                        ? 'Monthly pay. When it changes, revise it from the month the new figure starts — payroll uses the version in force for each month.'
                        : admin
                          ? 'Set each employee’s monthly salary once. When pay changes, add a new version from the month it starts — payroll uses the version in force for each month.'
                          : 'Your monthly salary as set by your organization.'
                }
            >
                {admin && staff.length > 0 && rules && !(single && salaries.length > 0) && (
                    <FormDialog
                        wide
                        primary
                        trigger={
                            <>
                                <Plus size={15} weight="bold" /> Set salary
                            </>
                        }
                        title="Set a salary"
                        description="Saving the same employee and month again replaces that version."
                        action={action + query}
                        label="Save salary"
                    >
                        <SalaryFields members={members} rules={rules} only={only} />
                    </FormDialog>
                )}
            </SectionHead>
            {admin && salaries.length === 0 && <p className={cardEmptyNote}>No salary set yet.</p>}
            <div className={records}>
                {withSalary.map((member) => {
                    const versions = salaries.filter((salary) => salary.member_id === member.id);
                    const current = salaryFor(versions, member.id, month) ?? versions[versions.length - 1];
                    const upcoming = current.effective_from > month;
                    const pay = current.breakdown;
                    const money = (cents: number) => formatAmount(cents, current.currency);
                    return (
                        <article className={record} key={member.id}>
                            <header className={recordHead}>
                                <span className={who}>
                                    <strong>{single ? 'Current salary' : member.name}</strong>
                                    <small className={whoDetail}>
                                        {upcoming ? 'Starts' : 'Since'} {formatMonth(current.effective_from)}
                                        {versions.length > 1 && ` · ${versions.length} versions`}
                                    </small>
                                </span>
                                {upcoming && <span className={badge('draft')}>Upcoming</span>}
                                {admin && rules && (
                                    <div className={cn(actions, 'ml-auto items-center')}>
                                        <FormDialog
                                            wide
                                            triggerClassName={cn(rowTrigger, 'gap-[6px]')}
                                            trigger={
                                                <>
                                                    <PencilSimple size={14} aria-hidden /> Revise salary
                                                </>
                                            }
                                            title={`Revise salary · ${member.name}`}
                                            description="Pick the month the new salary starts. Earlier months keep the old figures."
                                            action={action + query}
                                            label="Save new version"
                                        >
                                            <SalaryFields members={members} rules={rules} revising={current} />
                                        </FormDialog>
                                        {versions.length === 1 && (
                                            <RemoveVersion
                                                className={cn(rowTrigger, 'gap-[6px]')}
                                                action={`${action}/${current.id}${query}`}
                                                version={current}
                                            />
                                        )}
                                    </div>
                                )}
                            </header>
                            <dl className={amountsFour}>
                                <div className={amount}>
                                    <dt className={amountLabel}>Base salary</dt>
                                    <dd className={amountValue}>{money(pay.base)}</dd>
                                </div>
                                <div className={amount}>
                                    <dt className={amountLabel}>Gross</dt>
                                    <dd className={amountValue}>{money(pay.gross)}</dd>
                                </div>
                                <div className={amount}>
                                    <dt className={amountLabel}>CTC</dt>
                                    <dd className={amountValue}>{money(pay.ctc)}</dd>
                                </div>
                                <div className={amountNet}>
                                    <dt className={amountLabel}>Take-home</dt>
                                    <dd className={amountValue}>{money(pay.net)}</dd>
                                </div>
                            </dl>
                            <details className="mt-[10px]" open={single}>
                                <summary className={summaryLink}>Monthly breakdown</summary>
                                <div className="mt-3 grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-x-10 gap-y-[14px] max-[860px]:grid-cols-[minmax(0,1fr)]">
                                    <table className="mt-[10px] w-full max-w-[460px] border-collapse text-[13.5px] only:col-span-full only:max-w-[560px]">
                                        <tbody>
                                            <Line label="Base salary" value={money(pay.base)} />
                                            {current.allowance_items?.map((item, index) => (
                                                <Line key={index} label={item.name} value={money(item.amount)} />
                                            ))}
                                            <Line
                                                label="Other allowances"
                                                value={money(unitemized(pay.allowances, current.allowance_items))}
                                            />
                                            <Line label="Gross salary" value={money(pay.gross)} total />
                                            <Line
                                                label={`Employee SSF (${percent(current.employee_ssf_rate)})`}
                                                value={'− ' + money(pay.employee_ssf)}
                                                hide={!pay.employee_ssf}
                                            />
                                            <Line
                                                label={`Employee PF (${percent(current.employee_pf_rate)})`}
                                                value={'− ' + money(pay.employee_pf)}
                                                hide={!pay.employee_pf}
                                            />
                                            <Line label="CIT" value={'− ' + money(pay.cit)} hide={!pay.cit} />
                                            <Line label="Income tax (estimate)" value={'− ' + money(pay.tax)} />
                                            <Line label="Take-home" value={money(pay.net)} total />
                                            <Line
                                                label={`Employer SSF (${percent(current.employer_ssf_rate)})`}
                                                value={'+ ' + money(pay.employer_ssf)}
                                                hide={!pay.employer_ssf}
                                            />
                                            <Line
                                                label={`Employer PF (${percent(current.employer_pf_rate)})`}
                                                value={'+ ' + money(pay.employer_pf)}
                                                hide={!pay.employer_pf}
                                            />
                                            <Line label="Cost to company (CTC)" value={money(pay.ctc)} total />
                                        </tbody>
                                    </table>
                                    {versions.length > 1 && (
                                        <ul
                                            className="m-0 grid max-w-none list-none gap-[6px] p-0"
                                            aria-label="Salary versions"
                                        >
                                            {versions.map((version) => (
                                                <li
                                                    key={version.id}
                                                    className="m-0 flex items-center justify-between gap-3 rounded-[10px] border-b border-line bg-surface py-3 text-[14px] leading-[1.5] text-ink-3 last:border-b-0"
                                                >
                                                    <span className="min-w-0">
                                                        <strong className="block text-ink">
                                                            From {formatMonth(version.effective_from)}
                                                        </strong>
                                                        Base {formatAmount(version.breakdown.base, version.currency)} ·
                                                        CTC {formatAmount(version.breakdown.ctc, version.currency)}
                                                    </span>
                                                    {admin && (
                                                        <RemoveVersion
                                                            className="min-h-7 w-auto flex-none px-[10px] py-[3px]"
                                                            action={`${action}/${version.id}${query}`}
                                                            version={version}
                                                        />
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </details>
                        </article>
                    );
                })}
            </div>
            {admin && without.length > 0 && salaries.length > 0 && (
                <p className="mt-[7px] text-[14px] leading-[1.55] text-ink-2">
                    No salary set for {without.map((member) => member.name).join(', ')}.
                </p>
            )}
        </section>
    );
}

function RemoveVersion({ action, version, className }: { action: string; version: Salary; className: string }) {
    const { formatMonth } = useHRDates();
    return (
        <FormDialog
            danger
            triggerClassName={className}
            trigger="Remove"
            title="Remove this salary version?"
            description={`The version starting ${formatMonth(version.effective_from)} is deleted. Payroll drafts already created keep their figures.`}
            action={action}
            method="delete"
            label="Remove version"
        />
    );
}

function Line({ label, value, total, hide }: { label: string; value: string; total?: boolean; hide?: boolean }) {
    if (hide) return null;
    return (
        <tr className={total ? '[&>*]:border-t [&>*]:border-line [&>*]:font-[650] [&>*]:text-ink' : undefined}>
            <th scope="row" className="py-[6px] text-left font-medium text-ink-2">
                {label}
            </th>
            <td className="py-[6px] text-right font-medium whitespace-nowrap text-ink-2 tabular-nums">{value}</td>
        </tr>
    );
}

function percent(rate: number) {
    return `${rate / 100}%`;
}

function SalaryFields({
    members,
    rules,
    revising,
    only,
}: {
    members: Member[];
    rules: PayrollRules;
    revising?: Salary;
    only?: number;
}) {
    const [includeCIT, setIncludeCIT] = useState((revising?.cit ?? 0) > 0);
    const [includePF, setIncludePF] = useState(
        (revising?.employee_pf_rate ?? 0) > 0 || (revising?.employer_pf_rate ?? 0) > 0,
    );
    const amount = (cents?: number) => (cents ? (cents / 100).toFixed(2) : undefined);
    const allowanceItems = revising?.allowance_items ?? [];
    const legacyAllowance = revising ? unitemized(revising.allowances, allowanceItems) : 0;
    const canItemizeLegacy = legacyAllowance > 0 && allowanceItems.length < 20;
    const rate = (name: 'employee_ssf_rate' | 'employer_ssf_rate' | 'employee_pf_rate' | 'employer_pf_rate') => {
        if (revising) return revising[name] / 100;
        return name.includes('ssf') ? rules[name] / 100 : 0;
    };
    return (
        <>
            {revising ? (
                <input type="hidden" name="member_id" value={revising.member_id} />
            ) : (
                <EmployeeField members={members} only={only} />
            )}
            <div className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Effective from">
                    <CalendarMonthInput name="effective_from" defaultValue={thisMonth()} required />
                </Field>
                <Field label="Currency">
                    <select name="currency" defaultValue={revising?.currency ?? rules.currency}>
                        {currencies.map((currency) => (
                            <option key={currency}>{currency}</option>
                        ))}
                    </select>
                </Field>
                <Field label="Base salary">
                    <AmountInput name="base_salary" defaultValue={amount(revising?.base_salary)} required />
                </Field>
            </div>
            {legacyAllowance > 0 && !canItemizeLegacy && (
                <input type="hidden" name="allowances" value={amount(legacyAllowance)} />
            )}
            <PayItemFields
                kind="allowance"
                initial={
                    canItemizeLegacy
                        ? [...allowanceItems, { name: 'General allowance', amount: legacyAllowance }]
                        : allowanceItems
                }
            />
            <fieldset className={fieldsetPair}>
                <legend>Fund contributions</legend>
                {(
                    [
                        ['employee_ssf_rate', 'Employee SSF %'],
                        ['employer_ssf_rate', 'Employer SSF %'],
                    ] as const
                ).map(([name, label]) => (
                    <Field key={name} label={label}>
                        <input
                            name={name}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={99.99}
                            step="0.01"
                            defaultValue={rate(name)}
                        />
                    </Field>
                ))}
                <div className="col-span-full flex flex-wrap items-center gap-x-6 gap-y-2">
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={includePF}
                            onChange={(event) => setIncludePF(event.currentTarget.checked)}
                        />
                        Include Provident Fund (PF)
                    </label>
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={includeCIT}
                            onChange={(event) => setIncludeCIT(event.currentTarget.checked)}
                        />
                        Include CIT
                    </label>
                </div>
                {includeCIT && (
                    <Field label="CIT (employee, per month)">
                        <AmountInput name="cit" defaultValue={amount(revising?.cit)} />
                    </Field>
                )}
                {includePF &&
                    (
                        [
                            ['employee_pf_rate', 'Employee PF %'],
                            ['employer_pf_rate', 'Employer PF %'],
                        ] as const
                    ).map(([name, label]) => (
                        <Field key={name} label={label}>
                            <input
                                name={name}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={99.99}
                                step="0.01"
                                defaultValue={rate(name)}
                            />
                        </Field>
                    ))}
                {rules.fiscal_year && <p>
                    {rules.country} defaults: SSF {percent(rules.employee_ssf_rate)} employee +{' '}
                    {percent(rules.employer_ssf_rate)} employer. For provident fund instead, set SSF to 0 and PF to{' '}
                    {percent(rules.employee_pf_rate)} + {percent(rules.employer_pf_rate)}.
                </p>}
            </fieldset>
            <p className={prefillNote}>
                {rules.fiscal_year
                    ? `Income tax is estimated from ${rules.country}’s FY ${rules.fiscal_year} bands for ${rules.currency} salaries and can be adjusted on each draft.`
                    : 'Enter withholding for India manually on each payroll draft.'}
            </p>
        </>
    );
}

function AmountInput(props: { name: string; defaultValue?: string; required?: boolean }) {
    return (
        <input type="number" inputMode="decimal" min={0} max={999999999.99} step="0.01" placeholder="0.00" {...props} />
    );
}
