import { Link } from '@inertiajs/react';
import {
    AccountControls,
    AdminShell,
    Facts,
    StatusBadge,
    UsageFacts,
    day,
    type Plan,
    type Usage,
} from '@/components/pages/platformadmin/admin';
import { panel } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Organization, Team } from '@/types/teams';
import type { Account } from './Users';

export default function PlatformUser({
    user,
    memberships,
    organizations,
    plans,
    plan,
    usage,
    planNote,
    suspendedReason,
    self,
}: {
    user: Account;
    memberships: { id: number; role: string; team: Team }[];
    organizations: Organization[];
    plans: Plan[];
    plan: Plan | null;
    usage: Usage;
    planNote: string;
    suspendedReason: string;
    self: boolean;
}) {
    const locked = self ? 'This is you.' : user.platform_admin ? 'Platform administrators are protected.' : undefined;
    return (
        <AdminShell title={user.name} back="/platform-admin/users">
            <section className={cn(panel, 'mb-4 pb-5')}>
                <Facts
                    items={[
                        ['Email', user.email],
                        ['Account', user.kind === 'organization' ? 'Organization' : 'Individual'],
                        ['Email status', user.email_verified_at ? 'Verified' : 'Not verified'],
                        ['Joined', <span suppressHydrationWarning>{day(user.created_at)}</span>],
                        ['Status', <StatusBadge suspended={!!user.suspended_at} />],
                    ]}
                />
            </section>
            <section className={cn(panel, 'mb-4 pb-5')}>
                <h2 className="mb-3">Usage in their own workspaces</h2>
                <UsageFacts usage={usage} workspaces="Own workspaces" />
            </section>
            <AccountControls
                base={`/platform-admin/users/${user.id}`}
                account={user}
                plans={plans}
                plan={plan}
                planNote={planNote}
                suspended={user.suspended_at}
                suspendedReason={suspendedReason}
                confirmWith={user.email}
                confirmLabel="Their email address"
                locked={locked}
                planHelp="This plan covers the workspaces they own outside an organization. Branches follow their organization’s plan."
                deleteWarning={
                    organizations.length > 0
                        ? 'This person owns an organization. Delete the organization first.'
                        : 'Removes the person and every workspace they own, with its projects, tasks, chat and files. What they made in other people’s workspaces stays there.'
                }
            />
            <section className={cn(panel, 'mb-4 pb-4')}>
                <h2>Organizations they own</h2>
                {organizations.length ? (
                    <ul className="m-0 mt-2 list-none divide-y divide-line p-0">
                        {organizations.map((org) => (
                            <li key={org.id} className="py-[10px]">
                                <Link
                                    href={`/platform-admin/organizations/${org.id}`}
                                    className="font-semibold text-brand-ink hover:underline"
                                >
                                    {org.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-sm text-ink-3">None.</p>
                )}
            </section>
            <section className={cn(panel, 'pb-4')}>
                <h2>Workspaces</h2>
                {memberships.length ? (
                    <ul className="m-0 mt-2 list-none divide-y divide-line p-0">
                        {memberships.map((membership) => (
                            <li
                                key={membership.id}
                                className="flex flex-wrap items-baseline justify-between gap-3 py-[10px] text-[13.5px]"
                            >
                                <strong className="font-[600]">{membership.team.name}</strong>
                                <span className="text-ink-3">
                                    {membership.team.owner_id === user.id ? 'Owner' : membership.role}
                                    {membership.team.organization_id ? ' · branch of an organization' : ' · standalone'}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-sm text-ink-3">Not in any workspace.</p>
                )}
            </section>
        </AdminShell>
    );
}
