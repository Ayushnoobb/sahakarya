import { Form, router, usePage } from '@inertiajs/react';
import { Check, Crown, Desktop, Moon, PencilSimple, Sun } from '@phosphor-icons/react';
import { useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import { hueStyle } from '@/lib/people';
import { useTheme, type ThemeChoice } from '@/lib/theme';
import type { TeamPageProps } from '@/types/teams';

export type ProfileProps = { teamId?: number };

const themes: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Desktop },
];

export default function ProfileContent({ teamId }: ProfileProps) {
    const { auth, teams = [] } = usePage<TeamPageProps>().props;
    const { choice, setTheme } = useTheme();
    const [editing, setEditing] = useState(false);
    if (!auth) return null;
    return (
        <div className="sk-profile">
            <section className="sk-profile-card" aria-label="Account details">
                <div className="sk-profile-banner" aria-hidden="true" />
                <div className="sk-profile-identity">
                    <Avatar name={auth.name} size="xl" />
                    <div>
                        <h1>{auth.name}</h1>
                        <p>{auth.email}</p>
                    </div>
                    {!editing && (
                        <button type="button" className="ts-button" onClick={() => setEditing(true)}>
                            <PencilSimple size={15} />
                            Edit name
                        </button>
                    )}
                </div>
                {editing && (
                    <Form
                        action="/profile"
                        method="put"
                        className="sk-profile-form"
                        options={{ preserveScroll: true }}
                        onSuccess={() => setEditing(false)}
                    >
                        {({ errors, processing }) => (
                            <>
                                <label className="ts-field">
                                    <span>Full name</span>
                                    <input
                                        autoFocus
                                        name="name"
                                        defaultValue={auth.name}
                                        required
                                        maxLength={255}
                                        autoComplete="name"
                                        aria-invalid={!!errors.name}
                                        aria-describedby={errors.name ? 'profile-name-error' : undefined}
                                    />
                                </label>
                                {errors.name && (
                                    <p id="profile-name-error" role="alert" className="ts-error">
                                        {errors.name}
                                    </p>
                                )}
                                <div className="ts-project-form-actions">
                                    <button type="submit" className="ts-button ts-primary" disabled={processing}>
                                        {processing ? 'Saving…' : 'Save name'}
                                    </button>
                                    <button
                                        type="button"
                                        className="ts-button"
                                        disabled={processing}
                                        onClick={() => setEditing(false)}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
                <dl className="sk-profile-facts">
                    <div>
                        <dt>Email address</dt>
                        <dd>{auth.email}</dd>
                    </div>
                    <div>
                        <dt>Teams</dt>
                        <dd>{teams.length}</dd>
                    </div>
                    <div>
                        <dt>Teams you own</dt>
                        <dd>{teams.filter((team) => team.owner_id === auth.id).length}</dd>
                    </div>
                </dl>
            </section>

            <section className="sk-panel" aria-labelledby="appearance-heading">
                <header className="sk-panel-heading">
                    <h2 id="appearance-heading">Appearance</h2>
                    <span className="ts-caption">Saved on this device</span>
                </header>
                <div className="sk-theme-options" role="radiogroup" aria-label="Theme">
                    {themes.map((theme) => (
                        <button
                            type="button"
                            key={theme.value}
                            role="radio"
                            aria-checked={choice === theme.value}
                            className={`sk-theme-option is-${theme.value}`}
                            onClick={() => setTheme(theme.value)}
                        >
                            <span className="sk-theme-preview" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                            </span>
                            <span className="sk-theme-label">
                                <theme.icon size={15} />
                                {theme.label}
                                {choice === theme.value && <Check size={14} weight="bold" />}
                            </span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="sk-panel" aria-labelledby="email-heading">
                <header className="sk-panel-heading">
                    <h2 id="email-heading">Email preferences</h2>
                    <span className="ts-caption">Sent to {auth.email}</span>
                </header>
                <label className="sk-switch-row">
                    <span>
                        <strong>Digest emails</strong>
                        <small>A daily note about unread messages and a Monday summary of your tasks.</small>
                    </span>
                    <input
                        type="checkbox"
                        role="switch"
                        checked={auth.digest_emails}
                        onChange={(event) =>
                            router.put(
                                '/profile/email-preferences',
                                { digests: event.currentTarget.checked },
                                { preserveScroll: true },
                            )
                        }
                    />
                </label>
                <p className="sk-switch-note">
                    Invitations, assignments, leave decisions, roster changes and payslip notices are always sent.
                </p>
            </section>

            <section className="sk-panel" aria-labelledby="teams-heading">
                <header className="sk-panel-heading">
                    <h2 id="teams-heading">Your teams</h2>
                    <span className="ts-caption">One account, every workspace</span>
                </header>
                {teams.length ? (
                    <ul className="sk-team-rows">
                        {teams.map((team) => (
                            <li key={team.id}>
                                <span className="ts-team-initial" style={hueStyle(team.name)} aria-hidden="true">
                                    {team.name.slice(0, 1).toUpperCase()}
                                </span>
                                <strong>{team.name}</strong>
                                {team.owner_id === auth.id && (
                                    <span className="ts-role ts-owner">
                                        <Crown size={12} weight="fill" /> Owner
                                    </span>
                                )}
                                {team.id === teamId ? (
                                    <span className="ts-caption">Current workspace</span>
                                ) : (
                                    <button
                                        type="button"
                                        className="ts-button"
                                        onClick={() => router.put('/current-team', { team_id: team.id })}
                                    >
                                        Switch
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="sk-panel-empty">
                        <h3>No teams yet</h3>
                        <p>Create a team or join one with a team code.</p>
                    </div>
                )}
            </section>
        </div>
    );
}
