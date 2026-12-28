import CalendarMonthInput from '@/components/ui/CalendarMonthInput';
import { Head, Link } from '@inertiajs/react';
import { Plus } from '@phosphor-icons/react';
import {
    badge,
    card,
    cardEmptyNote,
    rowLink,
    EmployeeField,
    Field,
    FormDialog,
    HRForm,
    SectionHead,
    type Member,
} from '@/components/pages/hr/HRForm';
import { NepalDateInput } from '@/components/pages/hr/NepalDateInput';
import { currencies, formatAmount, thisMonth } from '@/components/pages/hr/Payroll';
import { useHRDates, today } from '@/components/pages/hr/format';
import TeamLayout from '@/layouts/TeamLayout';
import { pageHeading, table, tableWrap } from '@/lib/ui';
import type { Organization } from '@/types/teams';

type Repayment = { id: number; payroll_id: number | null; amount: number; paid_on: string; reference: string | null };
type Loan = {
    id: number;
    member_id: number;
    currency: string;
    principal: number;
    monthly_installment: number;
    balance: number;
    paid_on: string;
    first_period: string;
    reference: string;
    repayments: Repayment[] | null;
};
type Claim = {
    id: number;
    member_id: number;
    description: string;
    expense_on: string;
    currency: string;
    amount: number;
    status: 'pending' | 'approved' | 'rejected' | 'paid';
    paid_on: string | null;
    payment_reference: string | null;
};

function Amount({ name, max }: { name: string; max?: number }) {
    return <input name={name} type="number" min={0.01} max={max ?? 999999999.99} step="0.01" required />;
}

function Currency({ value }: { value: string }) {
    return (
        <Field label="Currency">
            <select name="currency" defaultValue={value}>
                {currencies.map((currency) => (
                    <option key={currency}>{currency}</option>
                ))}
            </select>
        </Field>
    );
}

export default function EmployeeFinance({
    organization,
    admin,
    memberId,
    members,
    section,
    jurisdiction,
    loans = [],
    reimbursements = [],
}: {
    organization: Organization;
    admin: boolean;
    memberId: number;
    members: Member[];
    section: 'loans' | 'reimbursements';
    jurisdiction: string;
    loans?: Loan[];
    reimbursements?: Claim[];
}) {
    const base = `/organizations/${organization.id}/hr`;
    const action = `${base}/${section}`;
    const isLoans = section === 'loans';
    const title = isLoans ? 'Employee loans' : 'Expense reimbursements';
    const nepal = jurisdiction === 'NP';
    const currency = nepal ? 'NPR' : 'INR';
    const canCreate = admin ? members.some((member) => member.active) : memberId !== 0;
    const employeeName = (id: number) => members.find((member) => member.id === id)?.name ?? 'Employee';
    const { formatDay, formatMonth } = useHRDates();
    return (
        <TeamLayout>
            <Head title={`${title} · ${organization.name}`} />
            <header className={pageHeading}>
                <div>
                    <h1>{title}</h1>
                    <p>{organization.name}</p>
                </div>
            </header>
            <nav className="mb-4 flex flex-wrap gap-2" aria-label="Employee finance">
                <Link className={rowLink} href={base + '/loans'} aria-current={isLoans ? 'page' : undefined}>
                    Loans
                </Link>
                <Link className={rowLink} href={base + '/reimbursements'} aria-current={!isLoans ? 'page' : undefined}>
                    Reimbursements
                </Link>
            </nav>
            <section className={card}>
                <SectionHead
                    title={isLoans ? 'Loan register' : 'Expense claims'}
                    hint={
                        isLoans
                            ? 'Outstanding balances and repayments for employee loans.'
                            : 'Submit work expenses and track review and payment.'
                    }
                >
                    {isLoans && admin && canCreate && (
                        <FormDialog
                            primary
                            trigger={
                                <>
                                    <Plus size={16} aria-hidden /> Record loan
                                </>
                            }
                            title="Record an employee loan"
                            description="Record a disbursed, interest-free loan. Payroll collects the monthly installment from available net pay in the loan currency."
                            action={action}
                            label="Record loan"
                        >
                            <EmployeeField members={members} />
                            <Currency value={currency} />
                            <Field label="Loan amount">
                                <Amount name="principal" />
                            </Field>
                            <Field label="Monthly installment">
                                <Amount name="monthly_installment" />
                            </Field>
                            <NepalDateInput
                                label="Disbursed on"
                                name="paid_on"
                               
                                defaultValue={today()}
                                max={today()}
                                required
                            />
                            <Field label="First payroll month">
                                <CalendarMonthInput name="first_period" defaultValue={thisMonth()} required />
                            </Field>
                            <Field label="Disbursement reference">
                                <input name="reference" maxLength={100} required />
                            </Field>
                        </FormDialog>
                    )}
                    {!isLoans && canCreate && (
                        <FormDialog
                            primary
                            trigger={
                                <>
                                    <Plus size={16} aria-hidden /> Submit expense
                                </>
                            }
                            title="Submit a reimbursement"
                            description="Enter the expense details for HR to review."
                            action={action}
                            label="Submit claim"
                        >
                            {admin && <EmployeeField members={members} />}
                            <Field label="Expense description">
                                <input name="description" maxLength={200} required />
                            </Field>
                            <NepalDateInput
                                label="Expense date"
                                name="expense_on"
                               
                                defaultValue={today()}
                                max={today()}
                                required
                            />
                            <Currency value={currency} />
                            <Field label="Amount">
                                <Amount name="amount" />
                            </Field>
                        </FormDialog>
                    )}
                </SectionHead>
                {isLoans ? (
                    loans.length ? (
                        <div className={tableWrap}>
                            <table className={table}>
                                <thead>
                                    <tr>
                                        <th scope="col">Loan</th>
                                        <th scope="col">Monthly repayment</th>
                                        <th scope="col">Outstanding</th>
                                        <th scope="col">Repayments</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loans.map((loan) => (
                                        <tr key={loan.id}>
                                            <td>
                                                <strong>{employeeName(loan.member_id)}</strong>
                                                <div>
                                                    {formatAmount(loan.principal, loan.currency)} · {loan.reference}
                                                </div>
                                                <small className="text-ink-3">{formatDay(loan.paid_on)}</small>
                                            </td>
                                            <td>
                                                {formatAmount(loan.monthly_installment, loan.currency)}
                                                <br />
                                                <small>From {formatMonth(loan.first_period)}</small>
                                            </td>
                                            <td className="whitespace-nowrap font-semibold">
                                                {formatAmount(loan.balance, loan.currency)}
                                            </td>
                                            <td>
                                                {!!loan.repayments?.length && (
                                                    <details className="mb-2">
                                                        <summary className="cursor-pointer">View repayments</summary>
                                                        <ul className="mt-2 grid gap-2">
                                                            {loan.repayments.map((repayment) => (
                                                                <li key={repayment.id}>
                                                                    {formatAmount(repayment.amount, loan.currency)} ·{' '}
                                                                    {formatDay(repayment.paid_on)} ·{' '}
                                                                    {repayment.reference ?? 'Payroll'}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </details>
                                                )}
                                                {admin && loan.balance > 0 && (
                                                    <FormDialog
                                                        trigger="Record repayment"
                                                        title="Record a direct repayment"
                                                        description="Use this for payments received outside payroll."
                                                        action={`${action}/${loan.id}/repayments`}
                                                        label="Record repayment"
                                                    >
                                                        <Field label={`Amount (${loan.currency})`}>
                                                            <Amount name="amount" max={loan.balance / 100} />
                                                        </Field>
                                                        <NepalDateInput
                                                            label="Received on"
                                                            name="paid_on"
                                                           
                                                            defaultValue={today()}
                                                            min={loan.paid_on}
                                                            max={today()}
                                                            required
                                                        />
                                                        <Field label="Payment reference">
                                                            <input name="reference" maxLength={100} required />
                                                        </Field>
                                                    </FormDialog>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className={cardEmptyNote}>No employee loans recorded.</p>
                    )
                ) : reimbursements.length ? (
                    <div className={tableWrap}>
                        <table className={table}>
                            <thead>
                                <tr>
                                    <th scope="col">Expense</th>
                                    <th scope="col">Amount</th>
                                    <th scope="col">Status</th>
                                    {admin && <th scope="col">Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {reimbursements.map((claim) => (
                                    <tr key={claim.id}>
                                        <td>
                                            <strong>{claim.description}</strong>
                                            <div>
                                                {employeeName(claim.member_id)} · {formatDay(claim.expense_on)}
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {formatAmount(claim.amount, claim.currency)}
                                        </td>
                                        <td>
                                            <span
                                                className={badge(
                                                    claim.status === 'paid' || claim.status === 'approved'
                                                        ? 'good'
                                                        : 'draft',
                                                )}
                                            >
                                                {claim.status}
                                            </span>
                                            {claim.paid_on && (
                                                <div>
                                                    {formatDay(claim.paid_on)} · {claim.payment_reference}
                                                </div>
                                            )}
                                        </td>
                                        {admin && (
                                            <td>
                                                <div className="flex flex-wrap gap-2">
                                                    {claim.status === 'pending' && (
                                                        <>
                                                            <HRForm
                                                                action={action + '/' + claim.id}
                                                                method="patch"
                                                                label="Approve"
                                                            >
                                                                <input type="hidden" name="status" value="approved" />
                                                            </HRForm>
                                                            <FormDialog
                                                                danger
                                                                trigger="Reject"
                                                                title="Reject expense claim?"
                                                                description={claim.description}
                                                                action={action + '/' + claim.id}
                                                                method="patch"
                                                                label="Reject claim"
                                                            >
                                                                <input type="hidden" name="status" value="rejected" />
                                                            </FormDialog>
                                                        </>
                                                    )}
                                                    {claim.status === 'approved' && (
                                                        <FormDialog
                                                            trigger="Record payment"
                                                            title="Record reimbursement payment"
                                                            description={`${claim.description} · ${formatAmount(claim.amount, claim.currency)}`}
                                                            action={action + '/' + claim.id}
                                                            method="patch"
                                                            label="Mark paid"
                                                        >
                                                            <input type="hidden" name="status" value="paid" />
                                                            <NepalDateInput
                                                                label="Paid on"
                                                                name="paid_on"
                                                               
                                                                defaultValue={today()}
                                                                min={claim.expense_on}
                                                                max={today()}
                                                                required
                                                            />
                                                            <Field label="Payment reference">
                                                                <input name="reference" maxLength={100} required />
                                                            </Field>
                                                        </FormDialog>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className={cardEmptyNote}>No reimbursement claims.</p>
                )}
            </section>
        </TeamLayout>
    );
}
