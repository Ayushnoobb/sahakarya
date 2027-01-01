import { Link } from '@inertiajs/react';
import { Field, FormDialog, rowTrigger } from '@/components/pages/hr/HRForm';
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
import type { Organization as OrganizationData, Team } from '@/types/teams';

function JurisdictionSettings({ organization, branch }: { organization: OrganizationData; branch?: Team }) {
    const jurisdiction = branch ? branch.payroll_jurisdiction : organization.payroll_jurisdiction;
    return (
        <FormDialog
            triggerClassName={cn('min-w-auto', rowTrigger)}
            trigger="Edit jurisdiction"
            title={branch ? `${branch.name} payroll jurisdiction` : 'Organization payroll jurisdiction'}
            description={
                branch
                    ? 'Employees with conflicting branch overrides use the organization default.'
                    : 'Nepal uses a July–June payroll year. India uses April–March and requires manual withholding.'
            }
            action={`/platform-admin/organizations/${organization.id}/payroll-jurisdiction`}
            method="patch"
            label="Save jurisdiction"
        >
            {branch && <input type="hidden" name="branch_id" value={branch.id} />}
            <Field label="Payroll jurisdiction">
                <select name="payroll_jurisdiction" defaultValue={jurisdiction ?? (branch ? '' : 'NP')}>
                    {branch && <option value="">Use organization default</option>}
                    <option value="NP">Nepal</option>
                    <option value="IN">India</option>
                </select>
            </Field>
        </FormDialog>
    );
}

type AdminOrganization = OrganizationData & {
    plan_id: number | null;
    plan_expires_at: string | null;
    suspended_at: string | null;
    created_at: string;
};

export default function PlatformOrganization({
    organization,
    branches,
    owner,
    plans,
    plan,
    usage,
    planNote,
    suspendedReason,
}: {
    organization: AdminOrganization;
    branches: Team[];
    owner: { id: number; name: string; email: string };
    plans: Plan[];
    plan: Plan | null;
    usage: Usage;
    planNote: string;
    suspendedReason: string;
}) {
    return (
        <AdminShell title={organization.name} back="/platform-admin/organizations">
            <section className={cn(panel, 'mb-4 pb-5')}>
                <Facts
                    items={[
                        [
                            'Owner',
                            <Link href={`/platform-admin/users/${owner.id}`} className="text-brand-ink hover:underline">
                                {owner.name}
                            </Link>,
                        ],
                        ['Owner email', owner.email],
                        ['HR', organization.hr_enabled ? 'Turned on' : 'Turned off'],
                        ['Created', <span suppressHydrationWarning>{day(organization.created_at)}</span>],
                        ['Status', <StatusBadge suspended={!!organization.suspended_at} />],
                    ]}
                />
            </section>
            <section className={cn(panel, 'mb-4 pb-5')}>
                <h2 className="mb-3">Usage</h2>
                <UsageFacts usage={usage} people="People" workspaces="Branches" />
            </section>
            <AccountControls
                base={`/platform-admin/organizations/${organization.id}`}
                account={organization}
                plans={plans}
                plan={plan}
                planNote={planNote}
                suspended={organization.suspended_at}
                suspendedReason={suspendedReason}
                confirmWith={organization.name}
                confirmLabel="The organization’s name"
                deleteWarning="Removes the organization, every branch, and all of their projects, tasks, chat, leads, expenses, HR and payroll records and files. The people keep their accounts."
            />
            <section className={cn(panel, 'mb-4 flex flex-wrap items-center justify-between gap-3')}>
                <div>
                    <h2>Default payroll jurisdiction</h2>
                    <p className="mt-1 text-sm text-ink-3">
                        {organization.payroll_jurisdiction === 'IN' ? 'India' : 'Nepal'}
                    </p>
                </div>
                <JurisdictionSettings organization={organization} />
            </section>
            <section className={panel}>
                <h2>Branches</h2>
                {branches.length ? (
                    <ul className="mt-3 divide-y divide-line">
                        {branches.map((branch) => (
                            <li key={branch.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                <div>
                                    <strong>{branch.name}</strong>
                                    <p className="mt-1 text-sm text-ink-3">
                                        {branch.payroll_jurisdiction === 'IN'
                                            ? 'India'
                                            : branch.payroll_jurisdiction === 'NP'
                                              ? 'Nepal'
                                              : 'Uses organization default'}
                                    </p>
                                </div>
                                <JurisdictionSettings organization={organization} branch={branch} />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-sm text-ink-3">No branches.</p>
                )}
            </section>
        </AdminShell>
    );
}
