import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, Clock, LockKey } from '@phosphor-icons/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';
import { button, buttonPrimary, errorText, field } from '@/lib/ui';
import { cn } from '@/lib/utils';

type Props = { token: string; email: string; expired: boolean };

export default function ResetPassword({ token, email, expired }: Props) {
    return (
        <div className="teamspace flex flex-col items-center min-h-dvh py-8 px-5 bg-bg bg-[radial-gradient(40%_50%_at_12%_0%,color-mix(in_srgb,#06b6d4_16%,transparent),transparent_70%),radial-gradient(45%_55%_at_100%_100%,color-mix(in_srgb,#f97316_14%,transparent),transparent_70%),radial-gradient(50%_60%_at_60%_30%,color-mix(in_srgb,#6d3df5_12%,transparent),transparent_70%)]">
            <Head title="Choose a new password · Sahakarya">
                <meta name="referrer" content="no-referrer" />
            </Head>
            <header className="text-center">
                <SahakaryaBrand />
            </header>
            <main className="w-full max-w-[465px] m-auto p-10 border border-line rounded-[24px] bg-surface shadow-(--shadow-lg) text-center animate-[sk-rise_0.45s_var(--ease-out)_both] max-[760px]:py-[30px] max-[760px]:px-6">
                <div className="grid place-items-center w-16 h-16 mt-0 mx-auto mb-[26px] rounded-[20px] bg-[image:var(--brand-gradient)] text-white shadow-[0_14px_30px_-10px_#6d3df599]">
                    {expired ? <Clock size={30} /> : <LockKey size={30} />}
                </div>
                <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                    {expired ? 'This link has expired.' : 'Choose a new password.'}
                </h1>
                <p className="mt-3 text-ink-3 text-[13px] leading-[1.7]">
                    {expired
                        ? 'Reset links work once and last 60 minutes. Request a fresh one to continue.'
                        : 'You’ll be signed in straight away, and signed out everywhere else.'}
                </p>
                {expired ? (
                    <Link href="/forgot-password" className={cn(button, buttonPrimary, 'w-full')}>
                        Request a new link
                    </Link>
                ) : (
                    <Form
                        action="/reset-password"
                        method="post"
                        className="grid gap-4 mt-6 text-left"
                        resetOnError={['password', 'password_confirmation']}
                    >
                        {({ errors, processing }) => (
                            <>
                                <input type="hidden" name="token" value={token} />
                                <label
                                    className={cn(
                                        field,
                                        '[&_input[readonly]]:bg-surface-2 [&_input[readonly]]:text-ink-3',
                                    )}
                                >
                                    <span>Email address</span>
                                    <input name="email" type="email" value={email} readOnly autoComplete="username" />
                                    {errors.email && (
                                        <span role="alert" className={errorText}>
                                            {errors.email}
                                        </span>
                                    )}
                                </label>
                                <label className={field}>
                                    <span>New password</span>
                                    <input
                                        name="password"
                                        type="password"
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        placeholder="At least 8 characters"
                                        aria-invalid={!!errors.password}
                                    />
                                    {errors.password && (
                                        <span role="alert" className={errorText}>
                                            {errors.password}
                                        </span>
                                    )}
                                </label>
                                <label className={field}>
                                    <span>Confirm new password</span>
                                    <input
                                        name="password_confirmation"
                                        type="password"
                                        required
                                        autoComplete="new-password"
                                        placeholder="Repeat your password"
                                    />
                                </label>
                                <button disabled={processing} className={cn(button, buttonPrimary, 'w-full')}>
                                    {processing ? 'Saving…' : 'Reset password'}
                                </button>
                            </>
                        )}
                    </Form>
                )}
                <Link href="/login" className="inline-flex items-center gap-[7px] mt-6 text-ink-3 text-[12px]">
                    <ArrowLeft size={15} />
                    Back to login
                </Link>
            </main>
        </div>
    );
}
