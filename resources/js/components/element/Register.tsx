import { ArrowLeft, Check, Eye, EyeSlash } from '@phosphor-icons/react';
import { useState } from 'react';
import { steps, useRegister } from '@/hooks/auth/useRegister';
import WorkspaceModeField from './WorkspaceModeField';

const stepFields = [
    [
        { name: 'name', label: 'Full name', type: 'text', placeholder: 'Your full name', autoComplete: 'name' },
        {
            name: 'email',
            label: 'Email address',
            type: 'email',
            placeholder: 'you@company.com',
            autoComplete: 'username',
        },
    ],
    [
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
    ],
] as const;

export function RegisterForm({ onLogin }: { onLogin: () => void }) {
    const {
        formValue,
        errors,
        updateField,
        handleSubmit,
        invitation,
        processing,
        step,
        back,
        sendCode,
        sendingCode,
        resendIn,
        email,
    } = useRegister();
    const [revealed, setRevealed] = useState(false);
    const invited = !!invitation;
    const last = invited || step === steps.length - 1;
    const fields = invited ? [...stepFields[0], ...stepFields[1]] : (stepFields[step] ?? []);
    return (
        <>
            {!invitation && <h1>Create your account</h1>}
            <p className="ts-auth-description">
                {invitation
                    ? 'Pick a name and a password. Your email is already confirmed by the invitation.'
                    : 'Three short steps and you’re in.'}
            </p>
            {!invited && (
                <ol className="sk-steps" aria-label="Sign-up progress">
                    {steps.map((label, index) => (
                        <li
                            key={label}
                            className={index < step ? 'is-done' : undefined}
                            aria-current={index === step ? 'step' : undefined}
                        >
                            <span aria-hidden>{index < step ? <Check size={12} weight="bold" /> : index + 1}</span>
                            {label}
                        </li>
                    ))}
                </ol>
            )}
            <form noValidate onSubmit={handleSubmit} className="ts-auth-fields">
                <fieldset disabled={processing} key={step} className="sa-auth-fade">
                    {!invited && step === 0 && (
                        <WorkspaceModeField
                            value={formValue.workspace_mode}
                            error={errors.workspace_mode}
                            onChange={(value) => updateField('workspace_mode', value)}
                        />
                    )}
                    {fields.map((field, index) => (
                        <label key={field.name} className="ts-field">
                            <span>{field.label}</span>
                            <span className="sk-input-wrap">
                                <input
                                    name={field.name}
                                    type={field.type === 'password' && revealed ? 'text' : field.type}
                                    autoComplete={field.autoComplete}
                                    autoFocus={(invited || step > 0) && index === 0}
                                    readOnly={invited && field.name === 'email'}
                                    required
                                    placeholder={field.placeholder}
                                    value={formValue[field.name]}
                                    onChange={(event) => updateField(field.name, event.currentTarget.value)}
                                    aria-invalid={!!errors[field.name]}
                                    aria-describedby={errors[field.name] ? `register-${field.name}-error` : undefined}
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
                                <span id={`register-${field.name}-error`} className="ts-error" role="alert">
                                    {errors[field.name]}
                                </span>
                            )}
                        </label>
                    ))}
                    {last && !invited && (
                        <>
                            <p className="sk-code-note" role="status">
                                {sendingCode ? 'Sending a code to ' : 'We sent a six-digit code to '}
                                <strong>{email}</strong>. It expires in 10 minutes.
                            </p>
                            <label className="ts-field">
                                <span>Verification code</span>
                                <input
                                    className="sk-code-input"
                                    name="verification_code"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    autoFocus
                                    placeholder="000000"
                                    value={formValue.verification_code}
                                    maxLength={6}
                                    required
                                    onChange={(event) =>
                                        updateField('verification_code', event.currentTarget.value.replace(/\D/g, ''))
                                    }
                                    aria-invalid={!!errors.verification_code}
                                    aria-describedby={errors.verification_code ? 'register-code-error' : undefined}
                                />
                                {errors.verification_code && (
                                    <span id="register-code-error" className="ts-error" role="alert">
                                        {errors.verification_code}
                                    </span>
                                )}
                            </label>
                            <p className="sk-code-resend">
                                Didn’t get it?{' '}
                                <button type="button" onClick={sendCode} disabled={sendingCode || resendIn > 0}>
                                    {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                                </button>
                            </p>
                        </>
                    )}
                    {errors.invitation && (
                        <p role="alert" className="ts-error">
                            {errors.invitation}
                        </p>
                    )}
                    {last && (
                        <p className="sk-legal-note">
                            By creating an account you agree to the <a href="/legal/terms">Terms of use</a> and{' '}
                            <a href="/legal/privacy">Privacy policy</a>.
                        </p>
                    )}
                    <div className="sk-step-actions">
                        {!invited && step > 0 && (
                            <button type="button" className="ts-button" onClick={back}>
                                <ArrowLeft size={15} aria-hidden /> Back
                            </button>
                        )}
                        <button className="ts-button ts-primary" disabled={processing}>
                            {!last
                                ? 'Continue'
                                : processing
                                  ? 'Creating account…'
                                  : invitation
                                    ? 'Create account and join'
                                    : 'Create account'}
                        </button>
                    </div>
                </fieldset>
            </form>
            {!invitation && (
                <p className="ts-auth-switch">
                    Already have an account?{' '}
                    <button type="button" onClick={onLogin}>
                        Log in
                    </button>
                </p>
            )}
        </>
    );
}
