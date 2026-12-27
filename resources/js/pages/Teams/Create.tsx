import { Form, Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Buildings, Key, Check } from '@phosphor-icons/react';
import TeamLayout from '@/layouts/TeamLayout';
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
            <div className="ts-onboarding">
                <div className="ts-page-heading">
                    <div>
                        <h1>{inOrganization ? 'A space for each branch.' : 'A space for your team.'}</h1>
                        <p>
                            {inOrganization
                                ? 'Add a branch to your organization, or join one you were given a code for.'
                                : 'Create a workspace, or join the people you already work with.'}
                        </p>
                    </div>
                </div>
                <div className="ts-choice-group" role="group" aria-label={`Choose how to add a ${noun}`}>
                    {choices
                        .filter((choice) => canCreate || choice.value === 'join')
                        .map(({ value, icon: Icon, title, detail }) => (
                            <button
                                key={value}
                                aria-pressed={mode === value}
                                onClick={() => setMode(value)}
                                className={`ts-choice ${mode === value ? 'is-selected' : ''}`}
                            >
                                <Icon size={25} />
                                <strong>{title}</strong>
                                <span>{detail}</span>
                                {mode === value && <Check size={16} className="ts-choice-check" />}
                            </button>
                        ))}
                </div>
                <section className="ts-onboarding-form" key={mode}>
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
                                <label className="ts-field">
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
                                    <p id="team-input-error" role="alert" className="ts-error">
                                        {errors.name || errors.code}
                                    </p>
                                )}
                                <button disabled={processing} className="ts-button ts-primary">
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
