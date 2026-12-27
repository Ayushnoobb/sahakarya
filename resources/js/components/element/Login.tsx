import { Eye, EyeSlash } from '@phosphor-icons/react';
import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { useLogin } from '@/hooks/auth/useLogin';
import { button, buttonPrimary, errorText, field as fieldBase } from '@/lib/ui';
import { cn } from '@/lib/utils';

// Sign-in fields are taller with larger text (16px on small screens so iOS does not zoom).
const authField = cn(
    fieldBase,
    '[&>span:first-child]:text-[12px] [&>span:first-child]:font-[550] [&_:is(input,select)]:h-[46px] [&_:is(input,select)]:text-[15px] max-[860px]:[&_:is(input,select)]:text-[16px] [&_input]:py-[11px] [&_input]:px-[13px]',
);
const inputWrap = 'relative block';
const reveal =
    'absolute top-1/2 right-[6px] grid place-items-center w-[34px] h-[34px] rounded-[8px] text-ink-3 [transform:translateY(-50%)] hover:bg-surface-2 hover:text-ink';
const description = 'mt-[10px] text-ink-3 text-[14.5px] leading-[1.7]';

export function LoginForm({ onRegister }: { onRegister: () => void }) {
    const { data, invitation, updateField, errors, processing, submit } = useLogin();
    const [revealed, setRevealed] = useState(false);
    return (
        <>
            {invitation ? (
                <p className={description}>
                    You already have an account with this email. Log in and you’ll join right away.
                </p>
            ) : (
                <>
                    <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                        Welcome back
                    </h1>
                    <p className={description}>Log in to pick up where your team left off.</p>
                </>
            )}
            <form noValidate onSubmit={submit} className="mt-[30px] max-[700px]:mt-[27px]">
                <fieldset disabled={processing} className="flex flex-col gap-[19px] p-0 border-0">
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
                        <label
                            className={cn(authField, field.type === 'password' && '[&_input]:pr-[44px]')}
                            key={field.name}
                        >
                            <span>{field.label}</span>
                            <span className={inputWrap}>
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
                                <span id={`${field.name}-error`} role="alert" className={cn(errorText, 'm-0')}>
                                    {errors[field.name]}
                                </span>
                            )}
                        </label>
                    ))}
                    <Link
                        href="/forgot-password"
                        className="self-end -mt-[6px] text-ink-3 text-[13px] font-[550] underline underline-offset-[3px] hover:text-ink"
                    >
                        Forgot your password?
                    </Link>
                    <button
                        className={cn(
                            button,
                            buttonPrimary,
                            'w-full min-h-[46px] mt-[5px] rounded-[11px] text-[15px] font-[650]',
                        )}
                        disabled={processing}
                    >
                        {processing ? 'Logging in…' : invitation ? 'Log in and join' : 'Log in'}
                    </button>
                </fieldset>
            </form>
            {!invitation && (
                <p className="mt-[25px] text-ink-3 text-[13.5px] text-center">
                    New to Sahakarya?{' '}
                    <button type="button" className="ml-[3px] text-brand-ink font-semibold" onClick={onRegister}>
                        Create an account
                    </button>
                </p>
            )}
        </>
    );
}
