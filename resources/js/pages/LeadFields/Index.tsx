import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import FieldSettings from '@/components/pages/leads/FieldSettings';
import type { LeadFieldsProps } from '@/components/pages/leads/leadTypes';

export default function LeadFields(props: LeadFieldsProps) {
    return (
        <TeamLayout teamId={props.team.id}>
            <Head title="Fields · Leads" />
            <FieldSettings {...props} />
        </TeamLayout>
    );
}
