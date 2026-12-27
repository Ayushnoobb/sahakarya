import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Buildings, Plus } from '@phosphor-icons/react';
import { Field, FormDialog, HRForm } from '@/components/pages/hr/HRForm';
import TeamLayout from '@/layouts/TeamLayout';
import { hueStyle } from '@/lib/people';
import type { Organization, Team, TeamPageProps } from '@/types/teams';

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export default function Organizations({
    organizations,
    workspaces,
    viewerId,
    branchAdminIds,
    employeeCounts = {},
    memberCounts = {},
}: {
    organizations: Organization[];
    workspaces: Team[];
    viewerId: number;
    branchAdminIds: number[];
    employeeCounts?: Record<number, number>;
    memberCounts?: Record<number, number>;
}) {
    const { currentTeamId } = usePage<TeamPageProps>().props;
    const only = organizations.length === 1 ? organizations[0] : undefined;
    return (
        <TeamLayout>
            <Head title={`${only?.name ?? 'Organization'} · Sahakarya`} />
            {!only && organizations.length > 0 && (
                <header className="ts-page-heading">
                    <div>
                        <h1>Organizations</h1>
                        <p>The companies you belong to and their workspaces.</p>
                    </div>
                </header>
            )}
            {organizations.map((organization) => {
                const teams = workspaces.filter((workspace) => workspace.organization_id === organization.id);
                const isOwner = organization.owner_id === viewerId;
                const canManage = branchAdminIds.includes(organization.id);
                const role = isOwner ? 'Owner' : canManage ? 'HR admin' : 'Employee';
                const Heading = only ? 'h1' : 'h2';
                const hr = `/organizations/${organization.id}/hr`;
                return (
                    <section className="sk-orgpage" key={organization.id}>
                        <header className="ts-page-heading">
                            <div>
                                <Heading>{organization.name}</Heading>
                                <p>
                                    You are {role === 'Employee' ? 'an employee' : `the ${role.toLowerCase()}`} of this
                                    organization.
                                </p>
                            </div>
                            {canManage && (
                                <FormDialog
                                    primary
                                    trigger={
                                        <>
                                            <Plus size={15} weight="bold" /> Add branch
                                        </>
                                    }
                                    title="Add a branch"
                                    description={`A branch is a new workspace inside ${organization.name}, with its own projects and chat.`}
                                    action={`/organizations/${organization.id}/branches`}
                                    label="Add branch"
                                >
                                    <Field label="Branch name">
                                        <input
                                            name="name"
                                            required
                                            maxLength={100}
                                            placeholder="e.g. Kathmandu office"
                                        />
                                    </Field>
                                </FormDialog>
                            )}
                        </header>
                        <dl className="sk-orgpage-stats">
                            <div>
                                <dt>Workspaces</dt>
                                <dd>{teams.length}</dd>
                            </div>
                            <div>
                                <dt>Employees</dt>
                                <dd>{employeeCounts[organization.id] ?? 0}</dd>
                            </div>
                            <div>
                                <dt>HR</dt>
                                <dd>
                                    {organization.hr_enabled ? 'On' : 'Off'}
                                    {(organization.hr_enabled || isOwner) && (
                                        <Link href={hr}>{organization.hr_enabled ? 'Open' : 'Set up'}</Link>
                                    )}
                                </dd>
                            </div>
                        </dl>
                        <div className="sk-panel sk-orgpage-list">
                            <h2>Workspaces</h2>
                            <p>Each branch is a workspace with its own projects, tasks and chat.</p>
                            {teams.length === 0 ? (
                                <p className="sk-orgpage-empty">
                                    {canManage
                                        ? 'No workspaces yet. Add a branch to give a team its own projects and chat.'
                                        : 'You are not in any of this organization’s workspaces yet.'}
                                </p>
                            ) : (
                                <ul>
                                    {teams.map((team) => (
                                        <li key={team.id}>
                                            <Link href={`/teams/${team.id}/overview`}>
                                                <span
                                                    className="sk-orgpage-mark"
                                                    style={hueStyle(team.name)}
                                                    aria-hidden
                                                >
                                                    {team.name.slice(0, 1).toUpperCase()}
                                                </span>
                                                <span>
                                                    <strong>{team.name}</strong>
                                                    <small>
                                                        {plural(memberCounts[team.id] ?? 0, 'member', 'members')}
                                                    </small>
                                                </span>
                                                {team.id === currentTeamId && (
                                                    <span className="sk-hr-badge">Current</span>
                                                )}
                                                <ArrowRight size={16} aria-hidden="true" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </section>
                );
            })}
            {organizations.length === 0 && (
                <div className="sk-orgs">
                    <section className="sk-org sk-org-empty">
                        <span className="sk-org-mark" aria-hidden="true">
                            <Buildings size={26} />
                        </span>
                        <h2>Create your organization</h2>
                        <p>
                            An organization groups your workspaces under one owner and adds an HR desk for shifts,
                            attendance, leave and payroll. If you are waiting for an invitation instead, the
                            organization will appear here once you accept it.
                        </p>
                        <HRForm action="/organizations" label="Create organization">
                            <Field label="Organization name">
                                <input name="name" required maxLength={100} placeholder="e.g. Aurora Group" />
                            </Field>
                        </HRForm>
                    </section>
                </div>
            )}
        </TeamLayout>
    );
}
