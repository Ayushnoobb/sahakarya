import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import DashboardContent, { type DashboardProps } from '@/components/pages/dashboard/DashboardContent';

export default function Dashboard(props: DashboardProps) {
    return (
        <TeamLayout teamId={props.team.id}>
            <Head title={`People · ${props.team.name}`} />
            <DashboardContent {...props} />
        </TeamLayout>
    );
}
