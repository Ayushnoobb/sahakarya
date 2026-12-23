import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import { Buildings, Key, Check } from '@phosphor-icons/react';
import TeamLayout from '@/layouts/TeamLayout';

export default function CreateTeam() {
    const [mode, setMode] = useState<'create' | 'join'>('create');
    return (
        <TeamLayout>
            <Head title="Add a team · Sahakarya" />
            <div className="ts-onboarding">
                <div className="ts-page-heading">
                    <div>
                        <h1>A space for your team.</h1>
                        <p>Create a workspace, or join the people you already work with.</p>
                    </div>
                </div>
                <div className="ts-choice-group" role="group" aria-label="Choose how to add a team">
                    {(
                        [
                            {
                                value: 'create',
                                icon: Buildings,
                                title: 'Create a team',
                                detail: 'Start a new workspace',
                            },
                            { value: 'join', icon: Key, title: 'Join a team', detail: 'Use an existing team code' },
                        ] as const
                    ).map(({ value, icon: Icon, title, detail }) => (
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
                    <h2>{mode === 'create' ? 'What’s your team called?' : 'Enter your team code'}</h2>
                    <p>
                        {mode === 'create'
                            ? 'Use a name your teammates will recognize.'
                            : 'Your team owner can find this on the People page.'}
                    </p>
                    <Form action={mode === 'create' ? '/teams' : '/team-memberships'} method="post">
                        {({ errors, processing }) => (
                            <>
                                <label className="ts-field">
                                    <span>{mode === 'create' ? 'Team name' : 'Team code'}</span>
                                    <input
                                        name={mode === 'create' ? 'name' : 'code'}
                                        placeholder={mode === 'create' ? 'e.g. Fusionexis' : 'Paste your team code'}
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
                                    {processing ? 'Please wait…' : mode === 'create' ? 'Create team' : 'Join team'}
                                </button>
                            </>
                        )}
                    </Form>
                </section>
                <p className="ts-onboarding-note">
                    Already part of another team? You can keep both and switch anytime.
                </p>
            </div>
        </TeamLayout>
    );
}
