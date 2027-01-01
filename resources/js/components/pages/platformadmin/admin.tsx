import { Field, FormDialog, HRForm, badge } from '@/components/pages/hr/HRForm';
import TeamLayout from '@/layouts/TeamLayout';
import { button, caption, navItem, navItemActive, navItemIdle, pageHeading, panel, search } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';

export type Plan = {
    id: number;
    audience: 'organization' | 'individual';
    name: string;
    description: string;
    currency: string;
    price_monthly: number;
    price_yearly: number;
    modules: string[] | null;
    highlights: string[] | null;
    max_members: number;
    max_workspaces: number;
    max_projects: number;
    is_default: boolean;
    is_active: boolean;
};
export type Listing<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};
export type Filters = { search: string; plan: number; status: string; kind: string };
export type Usage = {
    people: number;
    branches: number;
    projects: number;
    tasks: number;
    leads: number;
    transactions: number;
    messages: number;
};
export type PlatformEvent = {
    id: number;
    admin_name: string;
    action: string;
    subject: string;
    detail: string;
    created_at: string;
};
type Membership = { plan_id: number | null; plan_expires_at: string | null };

export const moduleLabels: Record<string, string> = {
    chat: 'Chat',
    calendar: 'Calendar',
    hr: 'HR: attendance, schedule, leave',
    payroll: 'Payroll, loans and claims',
    leads: 'Leads',
    expenses: 'Expenses',
};
const actionLabels: Record<string, string> = {
    'organization.plan': 'changed the plan of',
    'organization.suspended': 'suspended',
    'organization.reactivated': 'reactivated',
    'organization.deleted': 'deleted the organization',
    'user.plan': 'changed the plan of',
    'user.suspended': 'suspended',
    'user.reactivated': 'reactivated',
    'user.deleted': 'deleted the user',
    'plan.created': 'added the plan',
    'plan.updated': 'edited the plan',
    'plan.deleted': 'deleted the plan',
};

const sections = [
    { path: '/platform-admin', label: 'Dashboard' },
    { path: '/platform-admin/organizations', label: 'Organizations' },
    { path: '/platform-admin/users', label: 'Users' },
    { path: '/platform-admin/plans', label: 'Plans' },
    { path: '/platform-admin/activity', label: 'Activity' },
];

export const day = (value: string | null) =>
    value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const limit = (value: number) => (value > 0 ? String(value) : 'Unlimited');
export const price = (plan: Plan, amount: number) =>
    amount > 0 ? `${plan.currency} ${new Intl.NumberFormat('en-US').format(amount)}` : 'Free';
const lapsed = (account: Membership) => !!account.plan_expires_at && new Date(account.plan_expires_at) <= new Date();

/** The plan an account is really on: its own while that lasts, otherwise the default. */
export function planOf(account: Membership, plans: Plan[]) {
    const own = lapsed(account) ? undefined : plans.find((plan) => plan.id === account.plan_id);
    return own ?? plans.find((plan) => plan.is_default);
}

export function AdminShell({ title, back, children }: { title: string; back?: string; children: ReactNode }) {
    const path = usePage().url.split('?')[0];
    const current = [...sections].reverse().find((item) => path === item.path || path.startsWith(item.path + '/'));
    return (
        <TeamLayout>
            <Head title={`${title} · Sahakarya admin`} />
            <nav aria-label="Platform administration" className="mb-5 flex flex-wrap gap-2">
                {sections.map((section) => (
                    <Link
                        key={section.path}
                        href={section.path}
                        aria-current={section === current ? 'page' : undefined}
                        className={cn(navItem, section === current ? navItemActive : navItemIdle, 'w-auto px-4 py-2')}
                    >
                        {section.label}
                    </Link>
                ))}
            </nav>
            {back && (
                <Link href={back} className="text-sm font-semibold text-brand-ink hover:underline">
                    ← Back to the list
                </Link>
            )}
            <header className={cn(pageHeading, back && 'mt-3')}>
                <h1>{title}</h1>
            </header>
            {children}
        </TeamLayout>
    );
}

export function StatusBadge({ suspended }: { suspended: boolean }) {
    return <span className={badge(suspended ? 'rejected' : 'good')}>{suspended ? 'Suspended' : 'Active'}</span>;
}

export function PlanBadge({ account, plans }: { account: Membership; plans: Plan[] }) {
    const plan = planOf(account, plans);
    const own = plan && plan.id === account.plan_id;
    return (
        <span>
            {plan?.name ?? 'No plan'}
            {!own && plan && <span className="text-ink-3"> (default)</span>}
            {own && account.plan_expires_at && <span className={caption}>until {day(account.plan_expires_at)}</span>}
            {lapsed(account) && account.plan_id && <span className={caption}>its own plan has ended</span>}
        </span>
    );
}

/** Search box and filters of a list. Changing one reloads the list from its first page. */
export function ListFilters({
    path,
    filters,
    plans,
    kinds,
}: {
    path: string;
    filters: Filters;
    plans: Plan[];
    kinds?: boolean;
}) {
    const [words, setWords] = useState(filters.search);
    const apply = (change: Partial<Filters>) => {
        const next = { ...filters, search: words, ...change };
        const query = Object.fromEntries(Object.entries(next).filter(([, value]) => value && value !== '0'));
        router.get(path, query, { preserveState: true, preserveScroll: true, replace: true });
    };
    const select = 'h-10 rounded-[10px] border border-line-strong bg-surface px-3 text-[13.5px] text-ink';
    return (
        <form
            className="mb-4 flex flex-wrap items-center gap-[10px]"
            role="search"
            onSubmit={(event) => {
                event.preventDefault();
                apply({});
            }}
        >
            <label className={cn(search, 'min-w-[220px] flex-1')}>
                <MagnifyingGlass size={16} aria-hidden="true" />
                <input
                    type="search"
                    value={words}
                    placeholder={kinds ? 'Search by name or email' : 'Search by name'}
                    aria-label="Search"
                    onChange={(event) => setWords(event.target.value)}
                />
            </label>
            {kinds && (
                <select
                    className={select}
                    aria-label="Kind of account"
                    value={filters.kind}
                    onChange={(event) => apply({ kind: event.target.value })}
                >
                    <option value="">Every kind</option>
                    <option value="individual">Individual accounts</option>
                    <option value="organization">Organization accounts</option>
                </select>
            )}
            <select
                className={select}
                aria-label="Plan"
                value={filters.plan || ''}
                onChange={(event) => apply({ plan: Number(event.target.value) })}
            >
                <option value="">Every plan</option>
                {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                        {plan.name}
                    </option>
                ))}
            </select>
            <select
                className={select}
                aria-label="Status"
                value={filters.status}
                onChange={(event) => apply({ status: event.target.value })}
            >
                <option value="">Any status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
            </select>
            <button type="submit" className={button}>
                Search
            </button>
        </form>
    );
}

export function Pager({ listing }: { listing: Listing<unknown> }) {
    return (
        <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center gap-3">
            {listing.prev_page_url && (
                <Link className={button} href={listing.prev_page_url}>
                    Previous
                </Link>
            )}
            <span className="text-sm text-ink-3">
                {listing.total} in all · page {listing.current_page} of {listing.last_page}
            </span>
            {listing.next_page_url && (
                <Link className={button} href={listing.next_page_url}>
                    Next
                </Link>
            )}
        </nav>
    );
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
    return (
        <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-[10px]">
            {items.map(([label, value]) => (
                <div key={label} className="rounded-[14px] bg-surface-2 px-[14px] py-3">
                    <dt className="text-[12px] font-semibold text-ink-3">{label}</dt>
                    <dd className="m-0 mt-1 text-[15px] font-[650] text-ink [overflow-wrap:anywhere]">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

export function UsageFacts({ usage, people, workspaces }: { usage: Usage; people?: string; workspaces: string }) {
    const count = (value: number) => new Intl.NumberFormat('en-US').format(value);
    return (
        <Facts
            items={[
                ...(people ? ([[people, count(usage.people)]] as [string, ReactNode][]) : []),
                [workspaces, count(usage.branches)],
                ['Projects', count(usage.projects)],
                ['Tasks', count(usage.tasks)],
                ['Leads', count(usage.leads)],
                ['Transactions', count(usage.transactions)],
                ['Chat messages', count(usage.messages)],
            ]}
        />
    );
}

/** The plan, suspension and deletion controls shared by an organization's page and a user's page. */
export function AccountControls({
    base,
    account,
    plans,
    plan,
    planNote,
    suspended,
    suspendedReason,
    confirmWith,
    confirmLabel,
    locked,
    deleteWarning,
    planHelp,
}: {
    base: string;
    account: Membership;
    plans: Plan[];
    plan: Plan | null;
    planNote: string;
    suspended: string | null;
    suspendedReason: string;
    confirmWith: string;
    confirmLabel: string;
    locked?: string;
    deleteWarning: string;
    planHelp?: string;
}) {
    const own = plan && plan.id === account.plan_id;
    return (
        <>
            <section className={cn(panel, 'mb-4 pb-5')}>
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2>Membership plan</h2>
                        <p className="mt-1 text-sm text-ink-3">
                            {plan ? `${plan.name}${own ? '' : ' (default plan)'}` : 'No plan: nothing is held back.'}
                            {own && account.plan_expires_at && ` · until ${day(account.plan_expires_at)}`}
                            {planNote && ` · ${planNote}`}
                        </p>
                        {planHelp && <p className={cn(caption, 'mt-1')}>{planHelp}</p>}
                    </div>
                    <FormDialog
                        trigger="Change plan"
                        title="Change plan"
                        description="The account moves to the plan at once. Leave the end date empty for a plan that does not run out."
                        action={`${base}/plan`}
                        method="put"
                        label="Save plan"
                    >
                        <Field label="Plan">
                            <select name="plan_id" defaultValue={own ? (account.plan_id ?? 0) : 0}>
                                <option value={0}>Default plan</option>
                                {plans
                                    .filter((item) => item.is_active || item.id === account.plan_id)
                                    .map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.name}
                                        </option>
                                    ))}
                            </select>
                        </Field>
                        <Field label="Ends on (optional)">
                            <input
                                type="date"
                                name="expires_on"
                                defaultValue={own ? (account.plan_expires_at?.slice(0, 10) ?? '') : ''}
                            />
                        </Field>
                        <Field label="Note (optional)" className="col-span-full flex flex-col gap-2">
                            <input
                                name="note"
                                maxLength={255}
                                defaultValue={planNote}
                                placeholder="e.g. invoice number"
                            />
                        </Field>
                    </FormDialog>
                </div>
                {plan && (
                    <Facts
                        items={[
                            [
                                'Includes',
                                (plan.modules ?? []).map((key) => moduleLabels[key]?.split(':')[0] ?? key).join(', ') ||
                                    'Projects and tasks only',
                            ],
                            ['People', limit(plan.max_members)],
                            ['Workspaces', limit(plan.max_workspaces)],
                            ['Projects', limit(plan.max_projects)],
                        ]}
                    />
                )}
            </section>
            <section className={cn(panel, 'mb-4 flex flex-wrap items-center justify-between gap-3 pb-5')}>
                <div>
                    <h2>Access</h2>
                    <p className="mt-1 text-sm text-ink-3">
                        {suspended
                            ? `Suspended on ${day(suspended)}${suspendedReason ? `: ${suspendedReason}` : ''}`
                            : 'Active. Suspending blocks the app without deleting anything.'}
                    </p>
                </div>
                {locked ? (
                    <span className={caption}>{locked}</span>
                ) : suspended ? (
                    <HRForm action={`${base}/suspension`} method="delete" label="Reactivate" />
                ) : (
                    <FormDialog
                        trigger="Suspend"
                        danger
                        title="Suspend access"
                        description="They see a notice instead of the app until you reactivate them. Nothing is deleted."
                        action={`${base}/suspension`}
                        method="put"
                        label="Suspend"
                    >
                        <Field
                            label="Reason (optional, shown only to administrators)"
                            className="col-span-full flex flex-col gap-2"
                        >
                            <input name="reason" maxLength={255} />
                        </Field>
                    </FormDialog>
                )}
            </section>
            <section
                className={cn(panel, 'mb-4 flex flex-wrap items-center justify-between gap-3 border-danger/40 pb-5')}
            >
                <div>
                    <h2>Delete permanently</h2>
                    <p className="mt-1 max-w-[70ch] text-sm text-ink-3">{deleteWarning}</p>
                </div>
                {locked ? (
                    <span className={caption}>{locked}</span>
                ) : (
                    <FormDialog
                        trigger="Delete"
                        danger
                        title="Delete permanently"
                        description={`This cannot be undone. Type ${confirmWith} to confirm.`}
                        action={base}
                        method="delete"
                        label="Delete for good"
                    >
                        <Field label={confirmLabel} className="col-span-full flex flex-col gap-2">
                            <input name="confirm" required autoComplete="off" />
                        </Field>
                    </FormDialog>
                )}
            </section>
        </>
    );
}

export function EventList({ events }: { events: PlatformEvent[] }) {
    if (events.length === 0) return <p className="pb-2 text-sm text-ink-3">Nothing has been recorded yet.</p>;
    return (
        <ul className="m-0 list-none divide-y divide-line p-0">
            {events.map((event) => (
                <li
                    key={event.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-[10px] text-[13.5px]"
                >
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                        <strong className="font-[650]">{event.admin_name || 'Someone'}</strong>{' '}
                        {actionLabels[event.action] ?? event.action}{' '}
                        <strong className="font-[650]">{event.subject}</strong>
                        {event.detail && <span className="text-ink-3"> · {event.detail}</span>}
                    </span>
                    <time
                        className="shrink-0 text-[12px] text-ink-4"
                        dateTime={event.created_at}
                        suppressHydrationWarning
                    >
                        {new Date(event.created_at).toLocaleString('en-GB', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                        })}
                    </time>
                </li>
            ))}
        </ul>
    );
}
