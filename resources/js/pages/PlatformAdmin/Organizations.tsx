import { Link } from '@inertiajs/react';
import {
    AdminShell,
    ListFilters,
    Pager,
    PlanBadge,
    StatusBadge,
    day,
    type Filters,
    type Listing,
    type Plan,
} from '@/components/pages/platformadmin/admin';
import { table, tableWrap } from '@/lib/ui';
import type { Organization } from '@/types/teams';

type Row = Organization & {
    plan_id: number | null;
    plan_expires_at: string | null;
    suspended_at: string | null;
    created_at: string;
};

export default function PlatformOrganizations({
    organizations,
    owners,
    branches,
    people,
    plans,
    filters,
}: {
    organizations: Listing<Row>;
    owners: Record<string, { name: string; email: string }>;
    branches: Record<string, number>;
    people: Record<string, number>;
    plans: Plan[];
    filters: Filters;
}) {
    return (
        <AdminShell title="Organizations">
            <ListFilters path="/platform-admin/organizations" filters={filters} plans={plans} />
            {organizations.data.length === 0 ? (
                <p className="text-sm text-ink-3">No organizations match.</p>
            ) : (
                <div className={tableWrap}>
                    <table className={`${table} [&_th:first-child]:w-auto`}>
                        <thead>
                            <tr>
                                <th scope="col">Organization</th>
                                <th scope="col">Owner</th>
                                <th scope="col">Plan</th>
                                <th scope="col">People</th>
                                <th scope="col">Branches</th>
                                <th scope="col">Status</th>
                                <th scope="col">Created</th>
                            </tr>
                        </thead>
                        <tbody>
                            {organizations.data.map((org) => (
                                <tr key={org.id}>
                                    <td>
                                        <Link
                                            href={`/platform-admin/organizations/${org.id}`}
                                            className="font-semibold text-brand-ink hover:underline"
                                        >
                                            {org.name}
                                        </Link>
                                    </td>
                                    <td>
                                        {owners[org.owner_id]?.name}
                                        <span className="block text-[12px] text-ink-3">
                                            {owners[org.owner_id]?.email}
                                        </span>
                                    </td>
                                    <td>
                                        <PlanBadge account={org} plans={plans} />
                                    </td>
                                    <td>{people[org.id] ?? 0}</td>
                                    <td>{branches[org.id] ?? 0}</td>
                                    <td>
                                        <StatusBadge suspended={!!org.suspended_at} />
                                    </td>
                                    <td suppressHydrationWarning>{day(org.created_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Pager listing={organizations} />
        </AdminShell>
    );
}
