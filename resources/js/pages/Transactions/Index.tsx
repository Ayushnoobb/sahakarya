import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import TransactionsContent from '@/components/pages/transactions/TransactionsContent';
import type { TransactionsProps } from '@/components/pages/transactions/types';

export default function Transactions(props: TransactionsProps) {
    return (
        <TeamLayout teamId={props.team.id} fullWidth>
            <Head title={`Transactions · ${props.team.name}`} />
            <TransactionsContent {...props} />
        </TeamLayout>
    );
}
