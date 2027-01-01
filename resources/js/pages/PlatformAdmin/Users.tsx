import { Link } from '@inertiajs/react';
import { badge } from '@/components/pages/hr/HRForm';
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

export type Account = {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    kind: 'individual' | 'organization';
    plan_id: number | null;
    plan_expires_at: string | null;
    suspended_at: string | null;
    created_at: string;
    platform_admin: boolean;
};

export default function PlatformUsers({
    users,
    workspaces,
    plans,
    filters,
}: {
    users: Listing<Account>;
    workspaces: Record<string, number>;
    plans: Plan[];
    filters: Filters;
}) {
    return (
        <AdminShell title="Users">
            <ListFilters path="/platform-admin/users" filters={filters} plans={plans} kinds />
            {users.data.length === 0 ? (
                <p className="text-sm text-ink-3">No users match.</p>
            ) : (
                <div className={tableWrap}>
                    <table className={`${table} [&_th:first-child]:w-auto`}>
                        <thead>
                            <tr>
                                <th scope="col">Name</th>
                                <th scope="col">Account</th>
                                <th scope="col">Plan</th>
                                <th scope="col">Own workspaces</th>
                                <th scope="col">Email</th>
                                <th scope="col">Status</th>
                                <th scope="col">Joined</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.data.map((user) => (
                                <tr key={user.id}>
                                    <td>
                                        <Link
                                            href={`/platform-admin/users/${user.id}`}
                                            className="font-semibold text-brand-ink hover:underline"
                                        >
                                            {user.name}
                                        </Link>
                                        <span className="block text-[12px] text-ink-3">{user.email}</span>
                                    </td>
                                    <td>
                                        {user.kind === 'organization' ? 'Organization' : 'Individual'}
                                        {user.platform_admin && <span className={`${badge()} ml-2`}>Admin</span>}
                                    </td>
                                    <td>
                                        {user.kind === 'individual' ? <PlanBadge account={user} plans={plans} /> : '—'}
                                    </td>
                                    <td>{workspaces[user.id] ?? 0}</td>
                                    <td>{user.email_verified_at ? 'Verified' : 'Not verified'}</td>
                                    <td>
                                        <StatusBadge suspended={!!user.suspended_at} />
                                    </td>
                                    <td suppressHydrationWarning>{day(user.created_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Pager listing={users} />
        </AdminShell>
    );
}
