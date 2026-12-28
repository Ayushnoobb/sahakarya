import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import OverviewContent from '@/components/pages/transactions/OverviewContent';
import type { TransactionOverviewProps } from '@/components/pages/transactions/types';

export default function TransactionOverview(props: TransactionOverviewProps) {
    return (
        <TeamLayout teamId={props.team.id} fullWidth>
            <Head title={`Expense overview · ${props.team.name}`} />
            <OverviewContent {...props} />
        </TeamLayout>
    );
}
