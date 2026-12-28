import CalendarSwitcher from '@/components/layout/CalendarSwitcher';
import { calendarScope } from '@/lib/calendar';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Buildings, Plus } from '@phosphor-icons/react';
import { badge, Field, FormDialog, HRForm, pill, rowTrigger } from '@/components/pages/hr/HRForm';
import TeamLayout from '@/layouts/TeamLayout';
import { hueStyle } from '@/lib/people';
import { buttonPrimary, field, pageHeading, panel } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Organization, Team, TeamPageProps } from '@/types/teams';

const statTile = 'rounded-[20px] border border-line bg-surface px-[22px] py-[18px]';
const statLabel = 'text-[12.5px] font-semibold text-ink-3';
const statValue =
    'mx-0 mt-[6px] mb-0 flex items-baseline justify-between gap-3 text-[26px] font-bold tracking-[-0.02em]';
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
    const { props } = usePage<TeamPageProps>();
    const { currentTeamId } = props;
    const only = organizations.length === 1 ? organizations[0] : undefined;
    return (
        <TeamLayout>
            <Head title={`${only?.name ?? 'Organization'} · Sahakarya`} />
            {!only && organizations.length > 0 && (
                <header className={pageHeading}>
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
                    <section className="[&+&]:mt-12" key={organization.id}>
                        <header className={cn(pageHeading, 'mb-5')}>
                            <div>
                                <Heading className={only ? undefined : 'text-[24px] tracking-[-0.02em]'}>
                                    {organization.name}
                                </Heading>
                                <p>
                                    You are {role === 'Employee' ? 'an employee' : `the ${role.toLowerCase()}`} of this
                                    organization.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <CalendarSwitcher
                                    scope={calendarScope(props, `/organizations/${organization.id}/hr`)}
                                    label={`${organization.name} calendar`}
                                />
                                {canManage && (
                                    <FormDialog
                                        primary
                                        // Guests never see primary actions in a page heading.
                                        triggerClassName="min-w-auto max-[760px]:text-[11px] [.is-guest_&]:hidden!"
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
                            </div>
                        </header>
                        <dl className="mx-0 mt-0 mb-[14px] grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[14px] max-[640px]:grid-cols-[1fr]">
                            <div className={statTile}>
                                <dt className={statLabel}>Workspaces</dt>
                                <dd className={statValue}>{teams.length}</dd>
                            </div>
                            <div className={statTile}>
                                <dt className={statLabel}>Employees</dt>
                                <dd className={statValue}>{employeeCounts[organization.id] ?? 0}</dd>
                            </div>
                            <div className={statTile}>
                                <dt className={statLabel}>HR</dt>
                                <dd className={statValue}>
                                    {organization.hr_enabled ? 'On' : 'Off'}
                                    {(organization.hr_enabled || isOwner) && (
                                        <Link
                                            href={hr}
                                            className="text-[13.5px] font-semibold tracking-normal text-brand-ink hover:underline"
                                        >
                                            {organization.hr_enabled ? 'Open' : 'Set up'}
                                        </Link>
                                    )}
                                </dd>
                            </div>
                        </dl>
                        <div className={panel}>
                            <h2 className="text-[18px] tracking-[-0.01em]">Workspaces</h2>
                            <p className="mt-1 text-[13.5px] text-ink-3">
                                Each branch is a workspace with its own projects, tasks and chat.
                            </p>
                            {teams.length === 0 ? (
                                <p className="mt-[14px] rounded-[14px] border border-dashed border-line-strong p-[22px] text-center text-[13.5px] text-ink-3">
                                    {canManage
                                        ? 'No workspaces yet. Add a branch to give a team its own projects and chat.'
                                        : 'You are not in any of this organization’s workspaces yet.'}
                                </p>
                            ) : (
                                <ul className="mt-[14px] border-t border-line">
                                    {teams.map((team) => (
                                        <li
                                            key={team.id}
                                            className="group/row flex items-center gap-2 border-b border-line last:border-b-0"
                                        >
                                            <Link
                                                href={`/teams/${team.id}/overview`}
                                                className="group flex min-w-0 flex-1 items-center gap-[14px] rounded-none px-2 py-[14px] transition-[background] duration-150 ease-[ease] hover:bg-surface-2"
                                            >
                                                <span
                                                    className="grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-[oklch(var(--avatar-l)_var(--avatar-c)_var(--h,280))] font-bold text-[oklch(var(--avatar-ink-l)_0.13_var(--h,280))]"
                                                    style={hueStyle(team.name)}
                                                    aria-hidden
                                                >
                                                    {team.name.slice(0, 1).toUpperCase()}
                                                </span>
                                                <span className="grid min-w-0 flex-1 gap-[2px]">
                                                    <strong className="text-[15px] font-[650]">{team.name}</strong>
                                                    <small className="text-[12.5px] text-ink-3">
                                                        {plural(memberCounts[team.id] ?? 0, 'member', 'members')}
                                                    </small>
                                                </span>
                                                {team.id === currentTeamId && <span className={badge()}>Current</span>}
                                                <ArrowRight
                                                    size={16}
                                                    aria-hidden="true"
                                                    className="text-ink-4 transition-[transform] duration-150 ease-[ease] group-hover:[transform:translateX(3px)] group-hover:text-ink"
                                                />
                                            </Link>
                                            <CalendarSwitcher
                                                scope={calendarScope(props, `/teams/${team.id}/calendar`)}
                                                label={`${team.name} calendar`}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        {isOwner && organization.hr_enabled && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[13px] text-ink-3">
                                <span>HR covers attendance, shifts, leave and payroll for every branch.</span>
                                <FormDialog
                                    danger
                                    triggerClassName={cn('min-w-auto', rowTrigger)}
                                    trigger="Turn off HR"
                                    title="Turn off HR?"
                                    description="Employees lose access to shifts, attendance, leave and pay until you turn it on again. Nothing is deleted."
                                    action={`${hr}/settings`}
                                    method="patch"
                                    label="Turn off HR"
                                >
                                    <input type="hidden" name="enabled" value="off" />
                                </FormDialog>
                            </div>
                        )}
                    </section>
                );
            })}
            {organizations.length === 0 && (
                <div className="grid gap-[18px]">
                    <section className="mx-auto mt-[4vh] mb-0 grid max-w-[560px] justify-items-center gap-[10px] rounded-[26px] border border-line bg-surface px-8 py-10 text-center shadow-(--shadow-sm)">
                        <span
                            className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[17px] bg-[linear-gradient(135deg,#7b6ef9,#1fb6d7)] text-[22px] font-bold text-white"
                            aria-hidden="true"
                        >
                            <Buildings size={26} />
                        </span>
                        <h2 className="text-[26px] font-[650] tracking-[-0.03em]">Create your organization</h2>
                        <p className="text-[14.5px] leading-[1.55] text-ink-2">
                            An organization groups your workspaces under one owner and adds an HR desk for shifts,
                            attendance, leave and payroll. If you are waiting for an invitation instead, the
                            organization will appear here once you accept it.
                        </p>
                        <HRForm
                            action="/organizations"
                            label="Create organization"
                            className="mt-[10px] grid w-[min(360px,100%)] gap-3 text-left"
                            buttonClassName={cn(pill, buttonPrimary)}
                        >
                            <Field
                                label="Organization name"
                                className={cn(
                                    field,
                                    'grid gap-[6px] [&_:is(input,select)]:min-h-11 [&_:is(input,select)]:rounded-[12px] [&_:is(input,select)]:border-line [&_input]:px-[13px]',
                                )}
                            >
                                <input name="name" required maxLength={100} placeholder="e.g. Aurora Group" />
                            </Field>
                        </HRForm>
                    </section>
                </div>
            )}
        </TeamLayout>
    );
}
