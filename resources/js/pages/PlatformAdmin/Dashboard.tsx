import { Link } from '@inertiajs/react';
import { Buildings, CalendarPlus, Prohibit, SquaresFour, User, UsersThree } from '@phosphor-icons/react';
import KpiCard from '@/components/ui/KpiCard';
import { AdminShell, EventList, day, type Plan, type PlatformEvent } from '@/components/pages/platformadmin/admin';
import { panel, panelHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';

type Expiring = { href: string; name: string; kind: string; plan_id: number | null; expires_at: string };

export default function PlatformDashboard({
    totals,
    plans,
    accounts,
    expiring,
    newest,
    events,
}: {
    totals: Record<string, number>;
    plans: Plan[];
    accounts: Record<string, number>;
    expiring: Expiring[];
    newest: { id: number; name: string; created_at: string }[];
    events: PlatformEvent[];
}) {
    const most = Math.max(1, ...plans.map((plan) => accounts[plan.id] ?? 0));
    const count = (key: string) => String(totals[key] ?? 0);
    return (
        <AdminShell title="Sahakarya admin">
            <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
                <KpiCard
                    label="Organizations"
                    value={count('organizations')}
                    note={`${count('new_organizations')} new this month`}
                    tone="purple"
                    icon={Buildings}
                />
                <KpiCard
                    label="Users"
                    value={count('users')}
                    note={`${count('new_users')} new this month`}
                    tone="cyan"
                    icon={UsersThree}
                />
                <KpiCard label="Individual accounts" value={count('individuals')} tone="green" icon={User} />
                <KpiCard label="Workspaces" value={count('workspaces')} tone="orange" icon={SquaresFour} />
                <KpiCard
                    label="Suspended"
                    value={String((totals.suspended_organizations ?? 0) + (totals.suspended_users ?? 0))}
                    note={`${count('suspended_organizations')} organizations · ${count('suspended_users')} users`}
                    tone="red"
                    icon={Prohibit}
                />
                <KpiCard
                    label="Plans ending soon"
                    value={String(expiring.length)}
                    tone="amber"
                    icon={CalendarPlus}
                />
            </div>
            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-start gap-4 max-[980px]:grid-cols-[minmax(0,1fr)]">
                <section className={cn(panel, 'pb-5')}>
                    <div className={panelHeading}>
                        <h2>Accounts on each plan</h2>
                        <Link
                            href="/platform-admin/plans"
                            className="text-sm font-semibold text-brand-ink hover:underline"
                        >
                            Manage plans
                        </Link>
                    </div>
                    <ul className="m-0 flex list-none flex-col gap-3 p-0">
                        {plans.map((plan) => {
                            const total = accounts[plan.id] ?? 0;
                            return (
                                <li key={plan.id}>
                                    <div className="mb-1 flex items-baseline justify-between gap-3 text-[13.5px]">
                                        <span className="font-[600] text-ink">
                                            {plan.name}{' '}
                                            <span className="font-normal text-ink-3">
                                                · {plan.audience === 'organization' ? 'organizations' : 'individuals'}
                                                {plan.is_default && ' · default'}
                                                {!plan.is_active && ' · archived'}
                                            </span>
                                        </span>
                                        <strong className="font-[650] tabular-nums">{total}</strong>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                                        <div
                                            className="h-full rounded-full bg-brand"
                                            style={{ width: `${(total / most) * 100}%` }}
                                        />
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
                <section className={cn(panel, 'pb-5')}>
                    <div className={panelHeading}>
                        <h2>Plans ending soon</h2>
                    </div>
                    {expiring.length === 0 ? (
                        <p className="text-sm text-ink-3">No plan ends in the next 30 days.</p>
                    ) : (
                        <ul className="m-0 list-none divide-y divide-line p-0">
                            {expiring.map((item) => (
                                <li
                                    key={item.href}
                                    className="flex flex-wrap items-baseline justify-between gap-3 py-[10px] text-[13.5px]"
                                >
                                    <Link href={item.href} className="font-[600] text-brand-ink hover:underline">
                                        {item.name}
                                    </Link>
                                    <span className="text-ink-3">
                                        {item.kind} · {plans.find((plan) => plan.id === item.plan_id)?.name} ·{' '}
                                        {new Date(item.expires_at) <= new Date() ? 'ended' : 'ends'}{' '}
                                        {day(item.expires_at)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <section className={cn(panel, 'pb-5')}>
                    <div className={panelHeading}>
                        <h2>Newest organizations</h2>
                    </div>
                    {newest.length === 0 ? (
                        <p className="text-sm text-ink-3">No organizations yet.</p>
                    ) : (
                        <ul className="m-0 list-none divide-y divide-line p-0">
                            {newest.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-baseline justify-between gap-3 py-[10px] text-[13.5px]"
                                >
                                    <Link
                                        href={`/platform-admin/organizations/${item.id}`}
                                        className="font-[600] text-brand-ink hover:underline"
                                    >
                                        {item.name}
                                    </Link>
                                    <span className="text-ink-3" suppressHydrationWarning>
                                        {day(item.created_at)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <section className={cn(panel, 'pb-4')}>
                    <div className={panelHeading}>
                        <h2>Recent admin activity</h2>
                        <Link
                            href="/platform-admin/activity"
                            className="text-sm font-semibold text-brand-ink hover:underline"
                        >
                            See all
                        </Link>
                    </div>
                    <EventList events={events} />
                </section>
            </div>
        </AdminShell>
    );
}
