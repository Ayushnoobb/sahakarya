import { useLogin } from '@/hooks/auth/useLogin';

export function LoginForm({ onRegister }: { onRegister: () => void }) {
    const { data, updateField, errors, processing, submit } = useLogin();
    return (
        <>
            <h1>Log in to Sahakarya</h1>
            <p className="ts-auth-description">Enter your details to open your workspace.</p>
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
                            <input
                                name={field.name}
                                type={field.type}
                                autoComplete={field.autoComplete}
                                placeholder={field.placeholder}
                                required
                                value={data[field.name]}
                                onChange={(event) => updateField(field.name, event.currentTarget.value)}
                                aria-invalid={!!errors[field.name]}
                                aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                            />
                            {errors[field.name] && (
                                <span id={`${field.name}-error`} role="alert" className="ts-error">
                                    {errors[field.name]}
                                </span>
                            )}
                        </label>
                    ))}
                    <button className="ts-button ts-primary ts-full" disabled={processing}>
                        {processing ? 'Logging in…' : 'Log in'}
                    </button>
                </fieldset>
            </form>
            <p className="ts-auth-switch">
                New to Sahakarya?{' '}
                <button type="button" onClick={onRegister}>
                    Create an account
                </button>
            </p>
        </>
    );
}
