import { ArrowLeft, Check, Eye, EyeSlash } from '@phosphor-icons/react';
import { useState } from 'react';
import { steps, useRegister } from '@/hooks/auth/useRegister';
import { button, buttonPrimary, errorText, field as fieldBase } from '@/lib/ui';
import { cn } from '@/lib/utils';
import WorkspaceModeField from './WorkspaceModeField';

// Sign-in fields are taller with larger text (16px on small screens so iOS does not zoom).
const authField = cn(
    fieldBase,
    '[&>span:first-child]:text-[12px] [&>span:first-child]:font-[550] [&_:is(input,select)]:h-[46px] [&_:is(input,select)]:text-[15px] max-[860px]:[&_:is(input,select)]:text-[16px] [&_input]:py-[11px] [&_input]:px-[13px]',
);
const inputWrap = 'relative block';
const reveal =
    'absolute top-1/2 right-[6px] grid place-items-center w-[34px] h-[34px] rounded-[8px] text-ink-3 [transform:translateY(-50%)] hover:bg-surface-2 hover:text-ink';
const error = cn(errorText, 'm-0');
const stepButton = 'gap-[6px] min-h-[46px] mt-[5px] rounded-[11px]';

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
            {!invitation && (
                <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                    Create your account
                </h1>
            )}
            <p className="mt-[10px] text-ink-3 text-[14.5px] leading-[1.7]">
                {invitation
                    ? 'Pick a name and a password. Your email is already confirmed by the invitation.'
                    : 'Three short steps and you’re in.'}
            </p>
            {!invited && (
                <ol className="flex gap-[6px] mt-[22px] mx-0 mb-0 p-0 list-none" aria-label="Sign-up progress">
                    {steps.map((label, index) => (
                        <li
                            key={label}
                            className={cn(
                                'flex flex-1 items-center gap-[7px] pt-[9px] border-t-[3px] border-line text-ink-4 text-[12px] font-semibold whitespace-nowrap',
                                index <= step && 'border-brand text-ink',
                            )}
                            aria-current={index === step ? 'step' : undefined}
                        >
                            <span
                                aria-hidden
                                className={cn(
                                    'grid place-items-center w-[18px] h-[18px] rounded-full bg-surface-3 text-[11px]',
                                    index <= step && 'bg-brand text-on-brand',
                                )}
                            >
                                {index < step ? <Check size={12} weight="bold" /> : index + 1}
                            </span>
                            {label}
                        </li>
                    ))}
                </ol>
            )}
            <form noValidate onSubmit={handleSubmit} className={invited ? 'mt-[30px] max-[700px]:mt-[27px]' : 'mt-6'}>
                <fieldset
                    disabled={processing}
                    key={step}
                    className="flex flex-col gap-[19px] p-0 border-0 animate-[sk-rise_0.35s_var(--ease-out)_both]"
                >
                    {!invited && step === 0 && (
                        <WorkspaceModeField
                            value={formValue.workspace_mode}
                            error={errors.workspace_mode}
                            onChange={(value) => updateField('workspace_mode', value)}
                        />
                    )}
                    {fields.map((field, index) => (
                        <label
                            key={field.name}
                            className={cn(authField, field.type === 'password' && '[&_input]:pr-[44px]')}
                        >
                            <span>{field.label}</span>
                            <span className={inputWrap}>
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
                                        className={reveal}
                                        aria-label={revealed ? 'Hide password' : 'Show password'}
                                        aria-pressed={revealed}
                                        onClick={() => setRevealed(!revealed)}
                                    >
                                        {revealed ? <EyeSlash size={17} /> : <Eye size={17} />}
                                    </button>
                                )}
                            </span>
                            {errors[field.name] && (
                                <span id={`register-${field.name}-error`} className={error} role="alert">
                                    {errors[field.name]}
                                </span>
                            )}
                        </label>
                    ))}
                    {last && !invited && (
                        <>
                            <p className="m-0 text-ink-3 text-[13.5px] leading-[1.6]" role="status">
                                {sendingCode ? 'Sending a code to ' : 'We sent a six-digit code to '}
                                <strong className="text-ink [overflow-wrap:anywhere]">{email}</strong>. It expires in 10
                                minutes.
                            </p>
                            <label
                                className={cn(
                                    authField,
                                    '[&_:is(input,select)]:text-[22px] max-[860px]:[&_:is(input,select)]:text-[22px] [&_input]:tabular-nums [&_input]:tracking-[0.45em] [&_input]:text-center',
                                )}
                            >
                                <span>Verification code</span>
                                <input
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
                                    <span id="register-code-error" className={error} role="alert">
                                        {errors.verification_code}
                                    </span>
                                )}
                            </label>
                            <p className="-mt-[6px] mx-0 mb-0 text-ink-3 text-[13px]">
                                Didn’t get it?{' '}
                                <button
                                    type="button"
                                    className="text-brand-ink font-semibold disabled:text-ink-4 disabled:cursor-default"
                                    onClick={sendCode}
                                    disabled={sendingCode || resendIn > 0}
                                >
                                    {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                                </button>
                            </p>
                        </>
                    )}
                    {errors.invitation && (
                        <p role="alert" className={error}>
                            {errors.invitation}
                        </p>
                    )}
                    {last && (
                        <p className="m-0 text-ink-3 text-[12.5px] leading-[1.5] [&_a]:text-ink [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-[3px]">
                            By creating an account you agree to the <a href="/legal/terms">Terms of use</a> and{' '}
                            <a href="/legal/privacy">Privacy policy</a>.
                        </p>
                    )}
                    <div className="flex gap-[10px]">
                        {!invited && step > 0 && (
                            <button type="button" className={cn(button, stepButton)} onClick={back}>
                                <ArrowLeft size={15} aria-hidden /> Back
                            </button>
                        )}
                        <button
                            className={cn(button, buttonPrimary, stepButton, 'flex-1 text-[15px] font-[650]')}
                            disabled={processing}
                        >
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
                <p className="mt-[25px] text-ink-3 text-[13.5px] text-center">
                    Already have an account?{' '}
                    <button type="button" className="ml-[3px] text-brand-ink font-semibold" onClick={onLogin}>
                        Log in
                    </button>
                </p>
            )}
        </>
    );
}
