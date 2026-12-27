import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Key, PaperPlaneTilt } from '@phosphor-icons/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';
import { button, buttonPrimary, errorText, field } from '@/lib/ui';
import { cn } from '@/lib/utils';

export default function ForgotPassword() {
    const sent = !!usePage().flash.status;
    return (
        <div className="teamspace flex flex-col items-center min-h-dvh py-8 px-5 bg-bg bg-[radial-gradient(40%_50%_at_12%_0%,color-mix(in_srgb,#06b6d4_16%,transparent),transparent_70%),radial-gradient(45%_55%_at_100%_100%,color-mix(in_srgb,#f97316_14%,transparent),transparent_70%),radial-gradient(50%_60%_at_60%_30%,color-mix(in_srgb,#6d3df5_12%,transparent),transparent_70%)]">
            <Head title="Forgot password · Sahakarya" />
            <header className="text-center">
                <SahakaryaBrand />
            </header>
            <main className="w-full max-w-[465px] m-auto p-10 border border-line rounded-[24px] bg-surface shadow-(--shadow-lg) text-center animate-[sk-rise_0.45s_var(--ease-out)_both] max-[760px]:py-[30px] max-[760px]:px-6">
                <div className="grid place-items-center w-16 h-16 mt-0 mx-auto mb-[26px] rounded-[20px] bg-[image:var(--brand-gradient)] text-white shadow-[0_14px_30px_-10px_#6d3df599]">
                    {sent ? <PaperPlaneTilt size={30} /> : <Key size={30} />}
                </div>
                <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                    {sent ? 'Check your inbox.' : 'Forgot your password?'}
                </h1>
                <p className="mt-3 text-ink-3 text-[13px] leading-[1.7]">
                    {sent
                        ? 'If that email has an account, a reset link is on its way. It expires in 60 minutes.'
                        : 'Enter the email you signed up with and we’ll send you a link to choose a new one.'}
                </p>
                <Form action="/forgot-password" method="post" className="grid gap-4 mt-6 text-left" resetOnSuccess>
                    {({ errors, processing }) => (
                        <>
                            <label className={field}>
                                <span>Email address</span>
                                <input
                                    name="email"
                                    type="email"
                                    required
                                    maxLength={255}
                                    autoComplete="username"
                                    placeholder="you@company.com"
                                    aria-invalid={!!errors.email}
                                />
                                {errors.email && (
                                    <span role="alert" className={errorText}>
                                        {errors.email}
                                    </span>
                                )}
                            </label>
                            <button disabled={processing} className={cn(button, buttonPrimary, 'w-full')}>
                                {processing ? 'Sending…' : sent ? 'Send another link' : 'Send reset link'}
                            </button>
                        </>
                    )}
                </Form>
                <Link href="/login" className="inline-flex items-center gap-[7px] mt-6 text-ink-3 text-[12px]">
                    <ArrowLeft size={15} />
                    Back to login
                </Link>
            </main>
        </div>
    );
}
