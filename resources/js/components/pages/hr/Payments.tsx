import { NepalDateInput } from './NepalDateInput';
import { card, cardEmptyNote, EmployeeField, Field, FormDialog, SectionHead, type Member } from './HRForm';
import { table, tableWrap } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { today, useHRDates } from './format';
import { currencies, formatAmount, type PayrollEntry } from './Payroll';

export type Payment = {
    id: number;
    member_id: number;
    payroll_id: number | null;
    kind: 'salary' | 'advance';
    currency: string;
    amount: number;
    paid_on: string;
    method: string;
    reference: string;
};

const methods = {
    bank_transfer: 'Bank transfer',
    cash: 'Cash',
    cheque: 'Cheque',
    other: 'Other',
} as const;

export default function Payments({
    base,

    payments,
    payroll = [],
    kind,
    members,
    admin,
    employeeName,
}: {
    base: string;

    payments: Payment[];
    payroll?: PayrollEntry[];
    kind: Payment['kind'];
    members: Member[];
    admin: boolean;
    employeeName: (id: number) => string;
}) {
    const { formatDay, formatMonth } = useHRDates();
    const isAdvance = kind === 'advance';
    const shown = payments.filter((payment) => payment.kind === kind);
    const stayOnSection = () => {
        window.location.hash = isAdvance ? 'advances' : 'payroll';
    };
    const paidByPayroll = new Map<number, number>();
    for (const payment of payments) {
        if (payment.payroll_id === null) continue;
        paidByPayroll.set(payment.payroll_id, (paidByPayroll.get(payment.payroll_id) ?? 0) + payment.amount);
    }
    const unpaid = payroll.filter((entry) => entry.published_at && entry.net_pay > (paidByPayroll.get(entry.id) ?? 0));
    const common = (
        <>
            <Field label="Amount">
                <input
                    name="amount"
                    type="number"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    placeholder="0.00"
                    required
                />
            </Field>
            <NepalDateInput label="Payment date" name="paid_on" defaultValue={today()} max={today()} required />
            <Field label="Method">
                <select name="method">
                    {Object.entries(methods).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </Field>
            <Field label="Reference or receipt number">
                <input name="reference" maxLength={100} required />
            </Field>
        </>
    );

    return (
        <section className={card}>
            <SectionHead
                title={isAdvance ? 'Advance payments' : 'Salary payments'}
                hint={
                    isAdvance
                        ? 'Salary advances recorded separately from payslips.'
                        : !admin
                          ? 'Salary payments made to you.'
                          : unpaid.length > 0
                            ? `${unpaid.length} published ${unpaid.length === 1 ? 'payslip has' : 'payslips have'} an outstanding balance.`
                            : 'Publish a payslip to record a salary payment against it.'
                }
            >
                {isAdvance && admin && members.some((member) => member.active) && (
                    <FormDialog
                        trigger="Record advance"
                        title="Record an advance"
                        description="An advance is recorded on its own and is not deducted from a payslip."
                        action={base + '/payments'}
                        onSuccess={stayOnSection}
                        label="Record advance"
                    >
                        <EmployeeField members={members} />
                        <Field label="Currency">
                            <select name="currency" defaultValue="NPR">
                                {currencies.map((currency) => (
                                    <option key={currency}>{currency}</option>
                                ))}
                            </select>
                        </Field>
                        {common}
                    </FormDialog>
                )}
                {!isAdvance && admin && unpaid.length > 0 && (
                    <FormDialog
                        primary
                        trigger="Record salary payment"
                        title="Record a salary payment"
                        description="Pay against a published payslip. Part payments are allowed."
                        action={base + '/payments'}
                        onSuccess={stayOnSection}
                        label="Record payment"
                    >
                        <Field label="Payslip">
                            <select name="payroll_id" defaultValue="" required>
                                <option value="" disabled>
                                    Select a payslip
                                </option>
                                {unpaid.map((entry) => (
                                    <option key={entry.id} value={entry.id}>
                                        {entry.employee_name} · {formatMonth(entry.period)} ·{' '}
                                        {formatAmount(
                                            entry.net_pay - (paidByPayroll.get(entry.id) ?? 0),
                                            entry.currency,
                                        )}{' '}
                                        outstanding
                                    </option>
                                ))}
                            </select>
                        </Field>
                        {common}
                    </FormDialog>
                )}
            </SectionHead>
            {shown.length === 0 && (
                <p className={cardEmptyNote}>{isAdvance ? 'No advances recorded.' : 'No salary payments recorded.'}</p>
            )}
            {shown.length > 0 && (
                <div className={tableWrap}>
                    <table className={cn(table, '[&_:is(td,th)]:whitespace-nowrap')}>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Employee</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Reference</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((payment) => (
                                <tr key={payment.id}>
                                    <td>{formatDay(payment.paid_on)}</td>
                                    <td>
                                        <strong>{employeeName(payment.member_id)}</strong>
                                    </td>
                                    <td>
                                        <strong>{formatAmount(payment.amount, payment.currency)}</strong>
                                    </td>
                                    <td>{methods[payment.method as keyof typeof methods]}</td>
                                    <td>{payment.reference}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
