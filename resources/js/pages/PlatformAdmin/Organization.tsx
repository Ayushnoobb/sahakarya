import { Head, Link } from '@inertiajs/react';
import { Field, FormDialog, rowTrigger } from '@/components/pages/hr/HRForm';
import TeamLayout from '@/layouts/TeamLayout';
import { pageHeading, panel } from '@/lib/ui';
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

export default function PlatformOrganization({
    organization,
    branches,
}: {
    organization: OrganizationData;
    branches: Team[];
}) {
    return (
        <TeamLayout>
            <Head title={`${organization.name} · Sahakarya admin`} />
            <Link href="/platform-admin/organizations" className="text-sm font-semibold text-brand-ink hover:underline">
                All organizations
            </Link>
            <header className={cn(pageHeading, 'mt-4')}>
                <h1>{organization.name}</h1>
            </header>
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
        </TeamLayout>
    );
}
