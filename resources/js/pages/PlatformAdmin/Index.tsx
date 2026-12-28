import { Head, Link } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import { button, navItem, navItemActive, navItemIdle, pageHeading, panel, table, tableWrap } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Organization } from '@/types/teams';

type Listing<T> = {
    data: T[];
    current_page: number;
    last_page: number;
};

type Individual = {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
};

const sections = [
    { path: '/platform-admin/organizations', label: 'Organizations' },
    { path: '/platform-admin/individuals', label: 'Individual accounts' },
];

export default function PlatformAdminIndex({
    organizations,
    individuals,
}: {
    organizations?: Listing<Organization>;
    individuals?: Listing<Individual>;
}) {
    const listing = organizations ?? individuals;
    const path = organizations ? sections[0].path : sections[1].path;

    return (
        <TeamLayout>
            <Head title="Sahakarya admin" />
            <header className={pageHeading}>
                <h1>Sahakarya admin</h1>
            </header>
            <nav aria-label="Platform administration" className="mb-4 flex flex-wrap gap-2">
                {sections.map((section) => (
                    <Link
                        key={section.path}
                        href={section.path}
                        aria-current={section.path === path ? 'page' : undefined}
                        className={cn(navItem, section.path === path ? navItemActive : navItemIdle, 'px-3 py-2')}
                    >
                        {section.label}
                    </Link>
                ))}
            </nav>
            <section className={panel} aria-label={organizations ? 'Organizations' : 'Individual accounts'}>
                {listing?.data.length ? (
                    <div className={tableWrap}>
                        <table className={table}>
                            <thead>
                                <tr>
                                    <th scope="col">{organizations ? 'Organization' : 'Name'}</th>
                                    <th scope="col">{organizations ? 'Payroll jurisdiction' : 'Email address'}</th>
                                    <th scope="col">{organizations ? 'HR' : 'Email status'}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {organizations?.data.map((org) => (
                                    <tr key={org.id}>
                                        <td>
                                            <Link
                                                href={`/platform-admin/organizations/${org.id}`}
                                                className="font-semibold text-brand-ink hover:underline"
                                            >
                                                {org.name}
                                            </Link>
                                        </td>
                                        <td>{org.payroll_jurisdiction === 'IN' ? 'India' : 'Nepal'}</td>
                                        <td>{org.hr_enabled ? 'Enabled' : 'Disabled'}</td>
                                    </tr>
                                ))}
                                {individuals?.data.map((user) => (
                                    <tr key={user.id}>
                                        <td className="font-semibold">{user.name}</td>
                                        <td>{user.email}</td>
                                        <td>{user.email_verified_at ? 'Verified' : 'Pending verification'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-sm text-ink-3">{organizations ? 'No organizations.' : 'No individual accounts.'}</p>
                )}
                {listing && listing.last_page > 1 && (
                    <nav aria-label="Page navigation" className="mt-4 flex flex-wrap items-center gap-3">
                        {listing.current_page > 1 && (
                            <Link className={button} href={`${path}?page=${listing.current_page - 1}`}>Previous</Link>
                        )}
                        <span className="text-sm text-ink-3">
                            Page {listing.current_page} of {listing.last_page}
                        </span>
                        {listing.current_page < listing.last_page && (
                            <Link className={button} href={`${path}?page=${listing.current_page + 1}`}>Next</Link>
                        )}
                    </nav>
                )}
            </section>
        </TeamLayout>
    );
}
