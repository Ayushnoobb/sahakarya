import { Eye, EyeSlash } from '@phosphor-icons/react';
import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { useLogin } from '@/hooks/auth/useLogin';

export function LoginForm({ onRegister }: { onRegister: () => void }) {
    const { data, invitation, updateField, errors, processing, submit } = useLogin();
    const [revealed, setRevealed] = useState(false);
    return (
        <>
            {invitation ? (
                <p className="ts-auth-description">
                    You already have an account with this email. Log in and you’ll join right away.
                </p>
            ) : (
                <>
                    <h1>Welcome back</h1>
                    <p className="ts-auth-description">Log in to pick up where your team left off.</p>
                </>
            )}
            <form noValidate onSubmit={submit} className="ts-auth-fields">
                <fieldset disabled={processing}>
                    {(
                        [
                            {
                                name: 'email',
                                label: 'Email address',
                                type: 'email',
                                placeholder: 'you@company.com',
                                autoComplete: 'username',
                            },
                            {
                                name: 'password',
                                label: 'Password',
                                type: 'password',
                                placeholder: 'Enter your password',
                                autoComplete: 'current-password',
                            },
                        ] as const
                    ).map((field) => (
                        <label className="ts-field" key={field.name}>
                            <span>{field.label}</span>
                            <span className="sk-input-wrap">
                                <input
                                    name={field.name}
                                    type={field.type === 'password' && revealed ? 'text' : field.type}
                                    autoComplete={field.autoComplete}
                                    placeholder={field.placeholder}
                                    required
                                    readOnly={!!invitation && field.name === 'email'}
                                    value={data[field.name]}
                                    onChange={(event) => updateField(field.name, event.currentTarget.value)}
                                    aria-invalid={!!errors[field.name]}
                                    aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                                />
                                {field.type === 'password' && (
                                    <button
                                        type="button"
                                        className="sk-reveal"
                                        aria-label={revealed ? 'Hide password' : 'Show password'}
                                        aria-pressed={revealed}
                                        onClick={() => setRevealed(!revealed)}
                                    >
                                        {revealed ? <EyeSlash size={17} /> : <Eye size={17} />}
                                    </button>
                                )}
                            </span>
                            {errors[field.name] && (
                                <span id={`${field.name}-error`} role="alert" className="ts-error">
                                    {errors[field.name]}
                                </span>
                            )}
                        </label>
                    ))}
                    <Link href="/forgot-password" className="sk-forgot">
                        Forgot your password?
                    </Link>
                    <button className="ts-button ts-primary ts-full" disabled={processing}>
                        {processing ? 'Logging in…' : invitation ? 'Log in and join' : 'Log in'}
                    </button>
                </fieldset>
            </form>
            {!invitation && (
                <p className="ts-auth-switch">
                    New to Sahakarya?{' '}
                    <button type="button" onClick={onRegister}>
                        Create an account
                    </button>
                </p>
            )}
        </>
    );
}
