import { useRegister } from '@/hooks/auth/useRegister';

const fields = [
    { name: 'name', label: 'Full name', type: 'text', placeholder: 'Your full name', autoComplete: 'name' },
    { name: 'email', label: 'Email address', type: 'email', placeholder: 'you@company.com', autoComplete: 'username' },
    {
        name: 'password',
        label: 'Password',
        type: 'password',
        placeholder: 'At least 8 characters',
        autoComplete: 'new-password',
    },
    {
        name: 'password_confirmation',
        label: 'Confirm password',
        type: 'password',
        placeholder: 'Repeat your password',
        autoComplete: 'new-password',
    },
] as const;
export function RegisterForm({ onLogin }: { onLogin: () => void }) {
    const { formValue, errors, updateField, handleSubmit, invitation, processing } = useRegister();
    return (
        <>
            <h1>Create your account</h1>
            <p className="ts-auth-description">
                {invitation ? `Join ${invitation.teamName} in one step.` : 'Then create a team or join your teammates.'}
            </p>
            <form noValidate onSubmit={handleSubmit} className="ts-auth-fields">
                <fieldset disabled={processing}>
                    {fields.map((field) => (
                        <label key={field.name} className="ts-field">
                            <span>{field.label}</span>
                            <input
                                name={field.name}
                                type={field.type}
                                autoComplete={field.autoComplete}
                                required
                                placeholder={field.placeholder}
                                value={formValue[field.name]}
                                onChange={(event) => updateField(field.name, event.currentTarget.value)}
                                aria-invalid={!!errors[field.name]}
                                aria-describedby={errors[field.name] ? `register-${field.name}-error` : undefined}
                            />
                            {errors[field.name] && (
                                <span id={`register-${field.name}-error`} className="ts-error" role="alert">
                                    {errors[field.name]}
                                </span>
                            )}
                        </label>
                    ))}
                    {errors.invitation && (
                        <p role="alert" className="ts-error">
                            {errors.invitation}
                        </p>
                    )}
                    <button className="ts-button ts-primary ts-full" disabled={processing}>
                        {processing
                            ? 'Creating account…'
                            : invitation
                              ? 'Create account & join team'
                              : 'Create account'}
                    </button>
                </fieldset>
            </form>
            <p className="ts-auth-switch">
                Already have an account?{' '}
                <button type="button" onClick={onLogin}>
                    Log in
                </button>
            </p>
        </>
    );
}
