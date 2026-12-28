import CalendarMonthInput from '@/components/ui/CalendarMonthInput';
import { useCalendar } from '@/lib/calendar';
import { PayItemFields, unitemized, type PayItem } from './PayItemFields';
import { useState } from 'react';
import {
    ArrowsClockwise,
    CalendarPlus,
    CaretDown,
    DownloadSimple,
    Eye,
    PaperPlaneTilt,
    PencilSimple,
    Plus,
} from '@phosphor-icons/react';
import {
    actions,
    badge,
    card,
    cardEmptyNote,
    EmployeeField,
    Field,
    fieldsetPair,
    FormDialog,
    HRForm,
    prefillNote,
    rowLink,
    SectionHead,
    type Member,
} from './HRForm';
import { button, buttonPrimary, table, tableWrap } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { useHRDates } from './format';
import { salaryFor, type Salary } from './Salaries';

const periodField = 'relative inline-flex items-center text-ink-3';
const periodSelect =
    'h-[38px] appearance-none rounded-full border border-line bg-surface py-0 pr-9 pl-4 text-[13px] font-semibold text-ink hover:border-line-strong';
const periodCaret = 'pointer-events-none absolute right-3.5';
const months = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1).padStart(2, '0'),
    label: new Date(Date.UTC(2000, index, 1)).toLocaleDateString('en', { month: 'long', timeZone: 'UTC' }),
}));

const toolbarButton = cn(button, 'm-0 h-[38px] min-h-0 min-w-0 whitespace-nowrap');
const payrollCheckbox = 'block size-4 accent-ink';
const payrollIconButton = cn(rowLink, 'size-9 min-w-0 min-h-0 shrink-0 p-0');

const amountFields = [
    ['base_pay', 'Base pay'],
    ['overtime_pay', 'Overtime pay'],
    ['allowances', 'Other allowances'],
    ['bonuses', 'Other bonus amount'],
    ['unpaid_leave', 'Manual unpaid leave deduction'],
    ['tax_withheld', 'Tax withheld'],
    ['other_deductions', 'Other deductions'],
    ['employee_ssf', 'Employee SSF'],
    ['employee_pf', 'Employee PF'],
    ['employee_cit', 'CIT'],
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
    tax_catchup: number;
    loan_deduction: number;
    payroll_jurisdiction: string;
    net_pay: number;
    published_at: string | null;
    bonus_items: PayItem[] | null;
    allowance_items: PayItem[] | null;
    new_leave_dates: { date: string }[] | null;
    new_leave_total: number;
    excess_leave_deduction: number;
    leave_installments: number;
    defer_excess_leave: boolean;
};

export default function Payroll({
    base,

    entries,
    salaries = [],
    members,
    admin,
}: {
    base: string;

    entries: PayrollEntry[];
    salaries?: Salary[];
    members: Member[];
    admin: boolean;
}) {
    const { formatMonth } = useHRDates();
    const calendar = useCalendar();
    const [filterPeriod, setFilterPeriod] = useState(() => entries[0]?.period ?? thisMonth());
    const [selected, setSelected] = useState<number[]>([]);
    const [year, month] = filterPeriod.split('-');
    const years = [...new Set([year, thisMonth().slice(0, 4), ...entries.map((entry) => entry.period.slice(0, 4))])]
        .sort()
        .reverse();
    const visibleEntries = entries.filter((entry) => entry.period === filterPeriod);
    const drafts = admin ? visibleEntries.filter((entry) => !entry.published_at) : [];
    const selectedDrafts = drafts.filter((entry) => selected.includes(entry.id));
    const allSelected = drafts.length > 0 && selectedDrafts.length === drafts.length;
    const payroll = base + '/payroll';

    function changePeriod(period: string) {
        setFilterPeriod(period);
        setSelected([]);
    }

    return (
        <section className={card}>
            <SectionHead
                title="Payslips"
                hint={
                    admin
                        ? 'Prepare monthly drafts from saved salaries, review the amounts, then publish the payslips.'
                        : 'Payslips your organization has published for you.'
                }
            >
                {admin && (entries.length > 0 || salaries.length > 0) && (
                    <FormDialog
                        trigger={
                            <>
                                <CalendarPlus size={15} /> Prepare a month
                            </>
                        }
                        title="Prepare monthly payroll"
                        description="Choose who to include and optionally add a bonus. Employees with payroll for this month are skipped."
                        action={base + '/payroll-runs'}
                        label="Create drafts"
                        onSuccess={() => {
                            window.location.hash = 'payroll';
                        }}
                    >
                        <PayrollRunFields
                            members={members.filter((member) => member.active)}
                            defaultPeriod={filterPeriod}
                        />
                    </FormDialog>
                )}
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
                        <PayrollFields
                            members={members}
                            entries={entries}
                            salaries={salaries}
                            defaultPeriod={filterPeriod}
                        />
                    </FormDialog>
                )}
            </SectionHead>
            <div className="mb-4 flex min-h-[38px] flex-wrap items-center gap-2">
                {calendar === 'BS' ? (
                    <span className={periodField}>
                        <select aria-label="Pay period (BS)" className={periodSelect} value={filterPeriod} onChange={(event) => changePeriod(event.currentTarget.value)}>
                            {years.flatMap((option) => months.map(({ value }) => {
                                const period = option + '-' + value;
                                return <option key={period} value={period}>{formatMonth(period)}</option>;
                            }))}
                        </select>
                        <CaretDown size={13} weight="bold" aria-hidden className={periodCaret} />
                    </span>
                ) : (
                    <>
                        <span className={periodField}>
                            <select
                                aria-label="Year"
                                className={periodSelect}
                                value={year}
                                onChange={(event) => changePeriod(event.currentTarget.value + '-' + month)}
                            >
                                {years.map((option) => (
                                    <option key={option}>{option}</option>
                                ))}
                            </select>
                            <CaretDown size={13} weight="bold" aria-hidden className={periodCaret} />
                        </span>
                        <span className={periodField}>
                            <select
                                aria-label="Month"
                                className={periodSelect}
                                value={month}
                                onChange={(event) => changePeriod(year + '-' + event.currentTarget.value)}
                            >
                                {months.map(({ value, label }) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                            <CaretDown size={13} weight="bold" aria-hidden className={periodCaret} />
                        </span>
                    </>
                )}
                {admin && visibleEntries.some((entry) => entry.published_at) && (
                    <a
                        className={toolbarButton}
                        href={base + '/payroll-export?period=' + encodeURIComponent(filterPeriod)}
                    >
                        Download CSV
                    </a>
                )}
                {selectedDrafts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                        <span className="mr-1 text-[13px] font-medium text-ink-3" role="status">
                            {selectedDrafts.length} selected
                        </span>
                        <FormDialog
                            triggerClassName={toolbarButton}
                            trigger={
                                <>
                                    <ArrowsClockwise size={16} aria-hidden /> Regenerate selected
                                </>
                            }
                            title="Regenerate selected payslips"
                            description="Recalculate leave and loan deductions and estimate NPR withholding, including bonuses. This replaces any manual NPR withholding on the selected drafts."
                            action={base + '/payroll-regenerations'}
                            label="Regenerate drafts"
                        >
                            {selectedDrafts.map(({ id }) => (
                                <input key={id} type="hidden" name="payroll_ids[]" value={id} />
                            ))}
                        </FormDialog>
                        <HRForm
                            action={base + '/payroll-publications'}
                            label="Publish selected"
                            buttonClassName={cn(toolbarButton, buttonPrimary)}
                            onSuccess={() => {
                                setSelected([]);
                                window.location.hash = 'payroll';
                            }}
                        >
                            {selectedDrafts.map(({ id }) => (
                                <input key={id} type="hidden" name="payroll_ids[]" value={id} />
                            ))}
                        </HRForm>
                    </div>
                )}
            </div>
            {visibleEntries.length === 0 && (
                <p className={cardEmptyNote}>
                    No {admin ? 'payslips' : 'published payslips'} for {formatMonth(filterPeriod)}.
                </p>
            )}
            {visibleEntries.length > 0 && (
                <div className={tableWrap}>
                    <table
                        className={cn(
                            table,
                            '[&_:is(td,th)]:px-3 [&_:is(td,th)]:align-middle [&_:is(td,th)]:whitespace-nowrap [&_:is(td,th):first-child]:pl-4 [&_:is(td,th):last-child]:pr-4',
                            drafts.length > 0 ? '[&_th:first-child]:w-10!' : '[&_th:first-child]:w-auto!',
                        )}
                    >
                        <thead>
                            <tr>
                                {drafts.length > 0 && (
                                    <th scope="col">
                                        <input
                                            type="checkbox"
                                            className={payrollCheckbox}
                                            aria-label="Select all draft payslips"
                                            checked={allSelected}
                                            onChange={(event) =>
                                                setSelected(
                                                    event.currentTarget.checked ? drafts.map(({ id }) => id) : [],
                                                )
                                            }
                                        />
                                    </th>
                                )}
                                <th scope="col" className="w-full">
                                    Employee
                                </th>
                                <th scope="col" className="text-right">
                                    Gross pay
                                </th>
                                <th scope="col" className="text-right">
                                    Deductions
                                </th>
                                <th scope="col" className="text-right">
                                    Net pay
                                </th>
                                <th scope="col">Status</th>
                                <th scope="col" className="text-right">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleEntries.map((entry) => (
                                <tr
                                    key={entry.id}
                                    className={
                                        selected.includes(entry.id)
                                            ? '[&>td]:bg-[color-mix(in_srgb,var(--brand)_7%,var(--surface))]!'
                                            : undefined
                                    }
                                >
                                    {drafts.length > 0 && (
                                        <td>
                                            {!entry.published_at && (
                                                <input
                                                    type="checkbox"
                                                    className={payrollCheckbox}
                                                    checked={selected.includes(entry.id)}
                                                    aria-label={`Select ${entry.employee_name}, ${formatMonth(entry.period)}`}
                                                    onChange={(event) => {
                                                        const checked = event.currentTarget.checked;
                                                        setSelected((ids) =>
                                                            checked
                                                                ? [...ids, entry.id]
                                                                : ids.filter((id) => id !== entry.id),
                                                        );
                                                    }}
                                                />
                                            )}
                                        </td>
                                    )}
                                    <td className="min-w-[9rem] whitespace-normal!">
                                        <strong className="break-words">{entry.employee_name}</strong>
                                    </td>
                                    <td className="whitespace-nowrap text-right tabular-nums">
                                        {formatAmount(entry.gross_pay, entry.currency)}
                                    </td>
                                    <td className="text-right tabular-nums">
                                        <span className="whitespace-nowrap">
                                            {formatAmount(entry.deductions, entry.currency)}
                                        </span>
                                        {entry.loan_deduction > 0 && (
                                            <small className="block text-ink-3">
                                                Loan installment {formatAmount(entry.loan_deduction, entry.currency)}
                                            </small>
                                        )}
                                        {entry.tax_catchup > 0 && (
                                            <small className="block text-ink-3">
                                                Prior-month bonus tax {formatAmount(entry.tax_catchup, entry.currency)}
                                            </small>
                                        )}
                                        {entry.excess_leave_deduction > 0 && (
                                            <small className="block text-ink-3">
                                                Excess leave:{' '}
                                                {formatAmount(entry.excess_leave_deduction, entry.currency)}
                                            </small>
                                        )}
                                        {!!entry.new_leave_dates?.length && (
                                            <small className="block text-ink-3">
                                                {entry.new_leave_dates.length} excess leave days ·{' '}
                                                {formatAmount(entry.new_leave_total, entry.currency)} over{' '}
                                                {entry.leave_installments} month(s)
                                            </small>
                                        )}
                                    </td>
                                    <td className="whitespace-nowrap text-right font-semibold tabular-nums">
                                        {formatAmount(entry.net_pay, entry.currency)}
                                    </td>
                                    <td>
                                        <span className={badge(entry.published_at ? 'good' : 'draft')}>
                                            {entry.published_at ? 'Published' : 'Draft'}
                                        </span>
                                    </td>
                                    <td>
                                        <div
                                            className={cn(
                                                actions,
                                                'flex-nowrap items-center justify-end whitespace-nowrap',
                                            )}
                                        >
                                            <a
                                                href={payroll + '/' + entry.id}
                                                className={payrollIconButton}
                                                aria-label={entry.published_at ? 'Download PDF' : 'Preview PDF'}
                                                title={entry.published_at ? 'Download PDF' : 'Preview PDF'}
                                            >
                                                {entry.published_at ? (
                                                    <DownloadSimple size={17} aria-hidden />
                                                ) : (
                                                    <Eye size={17} aria-hidden />
                                                )}
                                            </a>
                                            {admin && !entry.published_at && (
                                                <>
                                                    <FormDialog
                                                        wide
                                                        triggerClassName={payrollIconButton}
                                                        trigger={<PencilSimple size={17} aria-hidden />}
                                                        triggerLabel="Edit draft"
                                                        title="Edit payroll draft"
                                                        description={
                                                            entry.employee_name + ' · ' + formatMonth(entry.period)
                                                        }
                                                        action={payroll}
                                                        label="Recalculate and save"
                                                    >
                                                        <PayrollFields members={members} editing={entry} />
                                                    </FormDialog>
                                                    <FormDialog
                                                        triggerClassName={payrollIconButton}
                                                        trigger={<ArrowsClockwise size={17} aria-hidden />}
                                                        triggerLabel="Regenerate payslip"
                                                        title="Regenerate draft payslip"
                                                        description="Recalculate leave and loan deductions and replace any manually entered NPR withholding with a new estimate, including bonuses."
                                                        action={payroll + '/' + entry.id + '/regenerate'}
                                                        label="Regenerate draft"
                                                    />
                                                    <HRForm
                                                        action={payroll + '/' + entry.id}
                                                        method="patch"
                                                        label="Publish payslip"
                                                        buttonClassName={payrollIconButton}
                                                        buttonIcon={<PaperPlaneTilt size={17} aria-hidden />}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

function PayrollRunFields({ members, defaultPeriod }: { members: Member[]; defaultPeriod: string }) {
    const [selected, setSelected] = useState<number[]>([]);
    const [basis, setBasis] = useState('');
    const allSelected = members.length > 0 && selected.length === members.length;
    return (
        <>
            <input type="hidden" name="selection" value="selected" />
            <Field label="Pay month">
                <CalendarMonthInput name="period" defaultValue={defaultPeriod} required />
            </Field>
            <fieldset>
                <legend>Employees · {selected.length} selected</legend>
                <div className="col-span-full flex flex-wrap gap-2">
                    <button
                        type="button"
                        className={button}
                        onClick={() => setSelected(members.map((member) => member.id))}
                        disabled={allSelected}
                    >
                        Select all
                    </button>
                    <button
                        type="button"
                        className={button}
                        onClick={() => setSelected([])}
                        disabled={!selected.length}
                    >
                        Clear selection
                    </button>
                </div>
                <div className="col-span-full grid max-h-48 gap-2 overflow-y-auto">
                    {members.map((member) => (
                        <label key={member.id} className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                name="member_ids[]"
                                value={member.id}
                                checked={selected.includes(member.id)}
                                onChange={(event) => {
                                    const checked = event.currentTarget.checked;
                                    setSelected((ids) =>
                                        checked ? [...ids, member.id] : ids.filter((id) => id !== member.id),
                                    );
                                }}
                            />
                            {member.name}
                        </label>
                    ))}
                </div>
            </fieldset>
            <fieldset>
                <legend>Optional bonus</legend>
                <Field label="Bonus basis">
                    <select name="bonus_basis" value={basis} onChange={(event) => setBasis(event.currentTarget.value)}>
                        <option value="">No bonus</option>
                        <option value="basic">Percentage of basic pay</option>
                        <option value="gross">Percentage of gross pay before bonus</option>
                        <option value="ctc">Percentage of CTC before bonus</option>
                        <option value="custom">Custom amount per employee</option>
                    </select>
                </Field>
                {basis && (
                    <>
                        <Field label="Bonus name">
                            <input name="bonus_name" placeholder="e.g. Performance bonus" maxLength={80} required />
                        </Field>
                        <Field
                            label={
                                basis === 'custom' ? 'Amount in each employee’s payroll currency' : 'Bonus percentage'
                            }
                        >
                            <input
                                key={basis}
                                name="bonus_value"
                                type="number"
                                min="0.01"
                                max="999999999.99"
                                step="0.01"
                                required
                            />
                        </Field>
                    </>
                )}
            </fieldset>
        </>
    );
}

const recurring: AmountField[] = [
    'base_pay',
    'allowances',
    'other_deductions',
    'employee_ssf',
    'employee_pf',
    'employee_cit',
    'employer_ssf',
    'employer_pf',
];

function PayrollFields({
    members,
    entries = [],
    salaries = [],
    editing,
    defaultPeriod,
}: {
    members: Member[];
    entries?: PayrollEntry[];
    salaries?: Salary[];
    editing?: PayrollEntry;
    defaultPeriod?: string;
}) {
    const { formatMonth } = useHRDates();
    const [memberId, setMemberId] = useState(0);
    const [period, setPeriod] = useState(() => defaultPeriod ?? thisMonth());
    const salary = editing ? undefined : salaryFor(salaries, memberId, period);
    const fromSalary: Partial<Record<AmountField, number>> | undefined = salary && {
        base_pay: salary.breakdown.base,
        allowances: unitemized(salary.breakdown.allowances, salary.allowance_items),
        employee_ssf: salary.breakdown.employee_ssf,
        employee_pf: salary.breakdown.employee_pf,
        employee_cit: salary.breakdown.cit,
        employer_ssf: salary.breakdown.employer_ssf,
        employer_pf: salary.breakdown.employer_pf,
    };
    // Entries arrive newest month first, so the first match is the employee's latest payroll.
    const last = editing || salary ? undefined : entries.find((entry) => entry.member_id === memberId);
    const amount = (name: AmountField) => {
        if (editing) return (editableAmount(editing, name) / 100).toFixed(2);
        if (fromSalary) return fromSalary[name] ? (fromSalary[name] / 100).toFixed(2) : undefined;
        if (last && recurring.includes(name)) return (editableAmount(last, name) / 100).toFixed(2);
        return undefined;
    };
    return (
        <>
            <input type="hidden" name="estimate_tax" value="yes" />
            {editing ? (
                <>
                    <input type="hidden" name="member_id" value={editing.member_id} />
                    <input type="hidden" name="period" value={editing.period} />
                </>
            ) : (
                <>
                    <EmployeeField members={members} onChange={setMemberId} />
                    <Field label="Pay month">
                        <CalendarMonthInput name="period" value={period} onChange={setPeriod} required />
                    </Field>
                </>
            )}
            <Field label="Currency">
                <select
                    name="currency"
                    key={`${memberId}-${salary?.id}`}
                    defaultValue={editing?.currency ?? salary?.currency ?? last?.currency ?? 'NPR'}
                >
                    {currencies.map((currency) => (
                        <option key={currency}>{currency}</option>
                    ))}
                </select>
            </Field>
            {salary && (
                <p className={prefillNote} role="status">
                    Filled in from the salary effective {formatMonth(salary.effective_from)}. Add overtime, bonuses or
                    deductions for this month.
                </p>
            )}
            {last && (
                <p className={prefillNote} role="status">
                    Filled in from {formatMonth(last.period)}. Change only what is different this month.
                </p>
            )}
            {groups.map((group) => (
                <fieldset key={`${group.title}-${memberId}-${salary?.id}`}>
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
                                    defaultValue={name === 'tax_withheld' && editing?.payroll_jurisdiction !== 'IN' ? undefined : amount(name)}
                                    placeholder="0.00"
                                />
                                {name === 'tax_withheld' && (
                                    <small>
                                        Enter withholding manually for India. For Nepal payroll in NPR, leave blank to estimate it with bonuses.
                                        {editing &&
                                            ` Current withholding: ${formatAmount(editing.tax_withheld, editing.currency)}.`}
                                    </small>
                                )}
                            </Field>
                        ))}
                </fieldset>
            ))}
            <PayItemFields
                key={`allowances-${editing?.id ?? memberId}-${salary?.id ?? last?.id ?? ''}`}
                kind="allowance"
                initial={editing?.allowance_items ?? salary?.allowance_items ?? last?.allowance_items ?? []}
            />
            <PayItemFields kind="bonus" initial={editing?.bonus_items ?? []} />
            <fieldset className={fieldsetPair}>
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
        fields: ['unpaid_leave', 'tax_withheld', 'other_deductions', 'employee_ssf', 'employee_pf', 'employee_cit'],
    },
    { title: 'Employer contributions', fields: ['employer_ssf', 'employer_pf'] },
];

function editableAmount(entry: PayrollEntry, name: AmountField) {
    if (name === 'allowances') return unitemized(entry.allowances, entry.allowance_items);
    if (name === 'bonuses') return unitemized(entry.bonuses, entry.bonus_items);
    return entry[name];
}

export function thisMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function formatAmount(cents: number, currency: string) {
    return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' }).format(cents / 100);
}
