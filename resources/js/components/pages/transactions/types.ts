import type { Team } from '@/types/teams';

export type Kind = 'receivable' | 'spent';
export type Status = 'pending' | 'done';
export type Transaction = {
    id: number;
    kind: Kind;
    status: Status;
    title: string;
    party: string;
    category: string;
    amount: number;
    entry_date: string;
    due_date: string | null;
    notes: string;
};
export type MonthTotal = { month: string; received: number; spent: number };
export type TransactionOverviewProps = {
    team: Team;
    month: string;
    entries: Transaction[] | null;
    trend: MonthTotal[];
};
export type TransactionsProps = {
    team: Team;
    month: string;
    entries: Transaction[] | null;
    categories: string[] | null;
    parties: string[] | null;
};

export const kindLabel: Record<Kind, string> = { receivable: 'Receivable', spent: 'Spent' };

// "Done" reads differently for money coming in and money going out.
export function statusLabel(kind: Kind, status: Status) {
    if (status === 'pending') return kind === 'receivable' ? 'To receive' : 'To pay';
    return kind === 'receivable' ? 'Received' : 'Paid';
}

const amount = new Intl.NumberFormat('en-US');
export function money(value: number) {
    return amount.format(value);
}
