import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import OverviewContent, { type OverviewProps } from '@/components/pages/overview/OverviewContent';

export default function Overview(props: OverviewProps) {
    return (
        <TeamLayout teamId={props.team.id}>
            <Head title={`Overview · ${props.team.name}`} />
            <OverviewContent {...props} />
        </TeamLayout>
    );
}
