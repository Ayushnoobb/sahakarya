import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import LeadDetail from '@/components/pages/leads/LeadDetail';
import type { LeadProps } from '@/components/pages/leads/leadTypes';

export default function Lead(props: LeadProps) {
    return (
        <TeamLayout teamId={props.team.id} fullWidth>
            <Head title={`${props.lead.name} · Leads`} />
            <LeadDetail key={props.lead.id} {...props} />
        </TeamLayout>
    );
}
