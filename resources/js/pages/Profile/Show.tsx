import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import ProfileContent, { type ProfileProps } from '@/components/pages/profile/ProfileContent';

export default function Profile({ teamId }: ProfileProps) {
    return (
        <TeamLayout teamId={teamId}>
            <Head title="Your profile · Sahakarya" />
            <ProfileContent teamId={teamId} />
        </TeamLayout>
    );
}
