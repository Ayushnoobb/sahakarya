import { useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import { EmployeeField, Field, FormDialog, HRForm, SectionHead, type Member } from './HRForm';
import { formatMonth } from './format';

const amountFields = [
    ['base_pay', 'Base pay'],
    ['overtime_pay', 'Overtime pay'],
    ['allowances', 'Allowances'],
    ['bonuses', 'Other bonus amount'],
    ['unpaid_leave', 'Manual unpaid leave deduction'],
    ['tax_withheld', 'Tax withheld'],
    ['other_deductions', 'Other deductions'],
    ['employee_ssf', 'Employee SSF'],
    ['employee_pf', 'Employee PF'],
    ['employer_ssf', 'Employer SSF'],
    ['employer_pf', 'Employer PF'],
] as const;

export const currencies = ['NPR', 'USD', 'INR', 'EUR', 'GBP'] as const;

type AmountField = (typeof amountFields)[number][0];

export type PayrollEntry = Record<AmountField, number> & {
    id: number;
    member_id: number;
    period: string;
    currency: (typeof currencies)[number];
    employee_name: string;
    gross_pay: number;
    deductions: number;
    net_pay: number;
    published_at: string | null;
    bonus_items: { name: string; amount: number }[] | null;
    new_leave_dates: { date: string }[] | null;
    new_leave_total: number;
    excess_leave_deduction: number;
    leave_installments: number;
    defer_excess_leave: boolean;
};

export default function Payroll({
    base,
    entries,
    members,
    admin,
}: {
    base: string;
    entries: PayrollEntry[];
    members: Member[];
    admin: boolean;
}) {
    const [exportPeriod, setExportPeriod] = useState('');
    const payroll = base + '/payroll';
    const periods = Array.from(new Set(entries.filter((entry) => entry.published_at).map((entry) => entry.period)));
    const month = periods.includes(exportPeriod) ? exportPeriod : periods[0];

    return (
        <section className="ts-onboarding-form">
            <SectionHead
                title={admin ? 'Payroll' : 'Payslips'}
                hint={
                    admin
                        ? 'Calculate a draft for each employee, check it, then publish the payslip.'
                        : 'Payslips your organization has published for you.'
                }
            >
                {admin && members.some((member) => member.active) && (
                    <FormDialog
                        wide
                        primary
                        trigger={
                            <>
                                <Plus size={15} weight="bold" /> Calculate payroll
                            </>
                        }
                        title="Calculate monthly payroll"
                        description="Enter pay, withholding and SSF/PF amounts. Employer contributions do not reduce net pay."
                        action={payroll}
                        label="Calculate and save draft"
                    >
                        <PayrollFields members={members} />
                    </FormDialog>
                )}
            </SectionHead>
            {admin && month && (
                <div className="sk-hr-toolbar">
                    <Field label="Export published month">
                        <select value={month} onChange={(event) => setExportPeriod(event.currentTarget.value)}>
                            {periods.map((period) => (
                                <option key={period} value={period}>
                                    {formatMonth(period)}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <a className="ts-button" href={base + '/payroll-export?period=' + encodeURIComponent(month)}>
                        Download CSV
                    </a>
                </div>
            )}
            {entries.length === 0 && (
                <p className="sk-hr-empty">{admin ? 'No payroll drafts yet.' : 'No published payslips yet.'}</p>
            )}
            <div className="sk-hr-records">
                {entries.map((entry) => (
                    <article className="sk-hr-record" key={entry.id}>
                        <header>
                            <span className="sk-roster-who">
                                <strong>{entry.employee_name}</strong>
                                <small>{formatMonth(entry.period)}</small>
                            </span>
                            <span className={`sk-hr-badge${entry.published_at ? ' is-good' : ' is-draft'}`}>
                                {entry.published_at ? 'Published' : 'Draft'}
                            </span>
                        </header>
                        <dl className="sk-hr-amounts">
                            <div>
                                <dt>Gross pay</dt>
                                <dd>{formatAmount(entry.gross_pay, entry.currency)}</dd>
                            </div>
                            <div>
                                <dt>Deductions</dt>
                                <dd>{formatAmount(entry.deductions, entry.currency)}</dd>
                            </div>
                            <div className="is-net">
                                <dt>Net pay</dt>
                                <dd>{formatAmount(entry.net_pay, entry.currency)}</dd>
                            </div>
                        </dl>
                        {entry.excess_leave_deduction > 0 && (
                            <p>
                                Excess leave deduction this month:{' '}
                                {formatAmount(entry.excess_leave_deduction, entry.currency)}
                            </p>
                        )}
                        {!!entry.new_leave_dates?.length && (
                            <p>
                                {entry.new_leave_dates.length} newly scheduled excess leave days ·{' '}
                                {formatAmount(entry.new_leave_total, entry.currency)} over {entry.leave_installments}{' '}
                                month(s)
                            </p>
                        )}
                        <div className="sk-hr-actions">
                            <a href={payroll + '/' + entry.id} className="ts-button">
                                {entry.published_at ? 'Download PDF' : 'Preview PDF'}
                            </a>
                            {admin && !entry.published_at && (
                                <>
                                    <FormDialog
                                        wide
                                        trigger="Edit draft"
                                        title="Edit payroll draft"
                                        description={`${entry.employee_name} · ${formatMonth(entry.period)}`}
                                        action={payroll}
                                        label="Recalculate and save"
                                    >
                                        <PayrollFields members={members} editing={entry} />
                                    </FormDialog>
                                    <HRForm action={payroll + '/' + entry.id} method="patch" label="Publish payslip" />
                                </>
                            )}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}

function PayrollFields({ members, editing }: { members: Member[]; editing?: PayrollEntry }) {
    return (
        <>
            {editing ? (
                <>
                    <input type="hidden" name="member_id" value={editing.member_id} />
                    <input type="hidden" name="period" value={editing.period} />
                </>
            ) : (
                <>
                    <EmployeeField members={members} />
                    <Field label="Pay month">
                        <input name="period" type="month" required />
                    </Field>
                </>
            )}
            <Field label="Currency">
                <select name="currency" defaultValue={editing?.currency ?? 'NPR'}>
                    {currencies.map((currency) => (
                        <option key={currency}>{currency}</option>
                    ))}
                </select>
            </Field>
            {groups.map((group) => (
                <fieldset key={group.title} className="sk-hr-group">
                    <legend>{group.title}</legend>
                    {amountFields
                        .filter(([name]) => group.fields.includes(name))
                        .map(([name, label]) => (
                            <Field key={name} label={label}>
                                <input
                                    name={name}
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    max={999999999.99}
                                    step="0.01"
                                    required={name === 'base_pay'}
                                    defaultValue={
                                        editing ? (editableAmount(editing, name) / 100).toFixed(2) : undefined
                                    }
                                    placeholder="0.00"
                                />
                            </Field>
                        ))}
                </fieldset>
            ))}
            <BonusFields initial={editing?.bonus_items ?? []} />
            <fieldset className="sk-hr-group">
                <legend>Excess leave</legend>
                <Field label="New excess leave deduction">
                    <select name="defer_excess_leave" defaultValue={editing?.defer_excess_leave ? 'yes' : ''}>
                        <option value="">Start deducting this month</option>
                        <option value="yes">Defer to a later payroll</option>
                    </select>
                </Field>
                <Field label="Monthly installments">
                    <input
                        name="leave_installments"
                        type="number"
                        min={1}
                        max={12}
                        defaultValue={editing?.leave_installments ?? 1}
                        required
                    />
                </Field>
                <p>Use 1 to collect the full amount this month. Existing installments remain due.</p>
            </fieldset>
        </>
    );
}

const groups: { title: string; fields: AmountField[] }[] = [
    { title: 'Earnings', fields: ['base_pay', 'overtime_pay', 'allowances', 'bonuses'] },
    {
        title: 'Deductions',
        fields: ['unpaid_leave', 'tax_withheld', 'other_deductions', 'employee_ssf', 'employee_pf'],
    },
    { title: 'Employer contributions', fields: ['employer_ssf', 'employer_pf'] },
];

function editableAmount(entry: PayrollEntry, name: AmountField) {
    if (name !== 'bonuses') return entry[name];
    return entry.bonuses - (entry.bonus_items ?? []).reduce((sum, item) => sum + item.amount, 0);
}

function BonusFields({ initial }: { initial: NonNullable<PayrollEntry['bonus_items']> }) {
    const [rows, setRows] = useState(() => initial.map((item, id) => ({ ...item, id })));
    const [nextId, setNextId] = useState(initial.length);
    return (
        <fieldset>
            <legend>Itemized bonuses</legend>
            {rows.map((row, index) => (
                <div key={row.id} className="sk-hr-break-row">
                    <Field label="Bonus name">
                        <input
                            name={`bonus_items[${index}][name]`}
                            defaultValue={row.name}
                            maxLength={80}
                            placeholder="e.g. Festival bonus"
                            required
                        />
                    </Field>
                    <Field label="Bonus amount">
                        <input
                            name={`bonus_items[${index}][amount]`}
                            type="number"
                            step="0.01"
                            min={0}
                            max={999999999.99}
                            defaultValue={row.amount === 0 ? undefined : (row.amount / 100).toFixed(2)}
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
            {rows.length < 20 && (
                <button
                    type="button"
                    className="ts-button"
                    onClick={() => {
                        setRows([...rows, { id: nextId, name: '', amount: 0 }]);
                        setNextId(nextId + 1);
                    }}
                >
                    Add bonus
                </button>
            )}
        </fieldset>
    );
}

export function formatAmount(cents: number, currency: string) {
    return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' }).format(cents / 100);
}
