import { EmployeeField, Field, FormDialog, SectionHead, type Member } from './HRForm';
import { formatDay, formatMonth, today } from './format';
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
    payroll,
    members,
    admin,
    employeeName,
}: {
    base: string;
    payments: Payment[];
    payroll: PayrollEntry[];
    members: Member[];
    admin: boolean;
    employeeName: (id: number) => string;
}) {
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
            <Field label="Payment date">
                <input name="paid_on" type="date" defaultValue={today()} required />
            </Field>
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
        <section className="ts-onboarding-form">
            <SectionHead
                title="Payments"
                hint={
                    !admin
                        ? 'Salary and advance payments made to you.'
                        : unpaid.length > 0
                          ? `${unpaid.length} published ${unpaid.length === 1 ? 'payslip has' : 'payslips have'} an outstanding balance.`
                          : 'Publish a payslip to record a salary payment against it.'
                }
            >
                {admin && members.some((member) => member.active) && (
                    <FormDialog
                        trigger="Record advance"
                        title="Record an advance"
                        description="An advance is recorded on its own and is not deducted from a payslip."
                        action={base + '/payments'}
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
                {admin && unpaid.length > 0 && (
                    <FormDialog
                        primary
                        trigger="Record salary payment"
                        title="Record a salary payment"
                        description="Pay against a published payslip. Part payments are allowed."
                        action={base + '/payments'}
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
            {payments.length === 0 && <p className="sk-hr-empty">No payments recorded.</p>}
            {payments.length > 0 && (
                <div className="ts-table-wrap">
                    <table className="ts-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Employee</th>
                                <th>Type</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Reference</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((payment) => (
                                <tr key={payment.id}>
                                    <td>{formatDay(payment.paid_on)}</td>
                                    <td>
                                        <strong>{employeeName(payment.member_id)}</strong>
                                    </td>
                                    <td>
                                        <span
                                            className={`sk-hr-badge${payment.kind === 'salary' ? ' is-good' : ' is-draft'}`}
                                        >
                                            {payment.kind === 'salary' ? 'Salary' : 'Advance'}
                                        </span>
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
