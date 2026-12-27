import { Head, Link } from '@inertiajs/react';
import { Buildings, CalendarDots, Clock, Money, Sun } from '@phosphor-icons/react';
import { HRForm } from '@/components/pages/hr/HRForm';
import TeamLayout from '@/layouts/TeamLayout';

const perks = [
    { icon: CalendarDots, text: 'See the shifts you are scheduled for' },
    { icon: Clock, text: 'Punch in and out, and take breaks' },
    { icon: Sun, text: 'Request leave and check your balance' },
    { icon: Money, text: 'Download your payslips and contracts' },
];

export default function AcceptInvitation({ organizationName, token }: { organizationName: string; token: string }) {
    return (
        <TeamLayout>
            <Head title={`Join ${organizationName} · Sahakarya`} />
            <div className="sk-org-invite">
                <span className="sk-org-mark" aria-hidden="true">
                    <Buildings size={26} />
                </span>
                <p className="sk-org-eyebrow">Organization invitation</p>
                <h1>Join {organizationName}</h1>
                <p>You have been invited to its HR workspace. Once you accept, you can:</p>
                <ul>
                    {perks.map((perk) => (
                        <li key={perk.text}>
                            <perk.icon size={18} aria-hidden="true" />
                            {perk.text}
                        </li>
                    ))}
                </ul>
                <div className="sk-org-invite-actions">
                    <HRForm action={'/organization-invitations/' + token} label="Accept invitation" />
                    <Link href="/dashboard" className="ts-button">
                        Not now
                    </Link>
                </div>
            </div>
        </TeamLayout>
    );
}
