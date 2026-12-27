import { Form, Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Buildings, Key, Check } from '@phosphor-icons/react';
import TeamLayout from '@/layouts/TeamLayout';
import { button, buttonPrimary, errorText, field, onboardingForm, pageHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Organization, TeamPageProps } from '@/types/teams';

export default function CreateTeam({
    organizations,
    selectedOrganizationId,
}: {
    organizations: Organization[];
    selectedOrganizationId: number;
}) {
    const { organizationMode, hrDesk } = usePage<TeamPageProps>().props;
    // Organization accounts add branches to their organization; individual accounts create teams.
    const organization =
        organizations.find((item) => item.id === selectedOrganizationId) ??
        (organizationMode || hrDesk ? organizations[0] : undefined);
    const inOrganization = !!organizationMode || !!hrDesk;
    const canCreate = !inOrganization || !!organization;
    const noun = inOrganization ? 'branch' : 'team';
    const [mode, setMode] = useState<'create' | 'join'>(canCreate ? 'create' : 'join');
    const choices = [
        {
            value: 'create',
            icon: Buildings,
            title: inOrganization ? 'Add a branch' : 'Create a team',
            detail: organization ? `A new workspace in ${organization.name}` : 'Start a new workspace',
        },
        { value: 'join', icon: Key, title: `Join a ${noun}`, detail: `Use an existing ${noun} code` },
    ] as const;
    return (
        <TeamLayout>
            <Head title={`Add a ${noun} · Sahakarya`} />
            <div className="max-w-[620px] my-10 mx-auto max-[760px]:my-[10px] max-[760px]:mx-0">
                <div className={cn(pageHeading, 'mb-[30px] max-[760px]:block')}>
                    <div>
                        <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                            {inOrganization ? 'A space for each branch.' : 'A space for your team.'}
                        </h1>
                        <p>
                            {inOrganization
                                ? 'Add a branch to your organization, or join one you were given a code for.'
                                : 'Create a workspace, or join the people you already work with.'}
                        </p>
                    </div>
                </div>
                <div
                    className="grid grid-cols-[1fr_1fr] gap-[14px] max-[380px]:grid-cols-[1fr]"
                    role="group"
                    aria-label={`Choose how to add a ${noun}`}
                >
                    {choices
                        .filter((choice) => canCreate || choice.value === 'join')
                        .map(({ value, icon: Icon, title, detail }) => (
                            <button
                                key={value}
                                aria-pressed={mode === value}
                                onClick={() => setMode(value)}
                                className={cn(
                                    'relative p-[22px] border-[1.5px] border-line rounded-[16px] bg-surface text-left [transition:border-color_0.15s,transform_0.2s_var(--ease-out),box-shadow_0.2s] hover:[transform:translateY(-2px)] max-[760px]:p-[18px]',
                                    mode === value
                                        ? 'border-brand bg-tint shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand)_18%,transparent)]'
                                        : 'shadow-(--shadow-sm) hover:shadow-(--shadow-md)',
                                )}
                            >
                                <Icon
                                    size={25}
                                    className={cn(
                                        'mb-5 max-[380px]:mb-[10px]',
                                        mode === value ? 'text-brand' : 'text-ink-3',
                                    )}
                                />
                                <strong className="block text-[15px] font-semibold">{title}</strong>
                                <span className="block mt-[5px] text-ink-3 text-[13px]">{detail}</span>
                                {mode === value && (
                                    <Check size={16} className="absolute top-[22px] right-5 text-brand" />
                                )}
                            </button>
                        ))}
                </div>
                <section className={onboardingForm} key={mode}>
                    <h2>{mode === 'create' ? `What’s the ${noun} called?` : `Enter the ${noun} code`}</h2>
                    <p>
                        {mode === 'create'
                            ? inOrganization
                                ? 'Use the name people know it by, such as the office or city.'
                                : 'Use a name your teammates will recognize.'
                            : `The ${noun} owner can find this on the People page.`}
                    </p>
                    <Form action={mode === 'create' ? '/teams' : '/team-memberships'} method="post">
                        {({ errors, processing }) => (
                            <>
                                {mode === 'create' && organization && (
                                    <input type="hidden" name="organization_id" value={organization.id} />
                                )}
                                <label className={field}>
                                    <span>{mode === 'create' ? `${capital(noun)} name` : `${capital(noun)} code`}</span>
                                    <input
                                        name={mode === 'create' ? 'name' : 'code'}
                                        placeholder={
                                            mode === 'create'
                                                ? inOrganization
                                                    ? 'e.g. Kathmandu office'
                                                    : 'e.g. Fusionexis'
                                                : `Paste the ${noun} code`
                                        }
                                        required
                                        maxLength={mode === 'create' ? 100 : 64}
                                        autoComplete="off"
                                        aria-invalid={!!(errors.name || errors.code)}
                                        aria-describedby="team-input-error"
                                    />
                                </label>
                                {(errors.name || errors.code) && (
                                    <p id="team-input-error" role="alert" className={errorText}>
                                        {errors.name || errors.code}
                                    </p>
                                )}
                                <button
                                    disabled={processing}
                                    className={cn(button, buttonPrimary, 'mt-[22px] min-w-[120px]')}
                                >
                                    {processing
                                        ? 'Please wait…'
                                        : mode === 'create'
                                          ? `Create ${noun}`
                                          : `Join ${noun}`}
                                </button>
                            </>
                        )}
                    </Form>
                </section>
            </div>
        </TeamLayout>
    );
}

const capital = (word: string) => word.slice(0, 1).toUpperCase() + word.slice(1);
