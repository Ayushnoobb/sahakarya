import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import LeadsContent from '@/components/pages/leads/LeadsContent';
import type { LeadStageProps } from '@/components/pages/leads/leadTypes';

export default function LeadStage(props: LeadStageProps) {
    return (
        <TeamLayout teamId={props.team.id} fullWidth>
            <Head title={`${props.stage.name} · Leads`} />
            <LeadsContent key={props.stage.id} {...props} />
        </TeamLayout>
    );
}
