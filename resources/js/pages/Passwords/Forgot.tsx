import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Key, PaperPlaneTilt } from '@phosphor-icons/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';

export default function ForgotPassword() {
    const sent = !!usePage().flash.status;
    return (
        <div className="teamspace ts-invitation-page">
            <Head title="Forgot password · Sahakarya" />
            <header>
                <SahakaryaBrand />
            </header>
            <main className="ts-invitation-sheet">
                <div className="ts-envelope">{sent ? <PaperPlaneTilt size={30} /> : <Key size={30} />}</div>
                <h1>{sent ? 'Check your inbox.' : 'Forgot your password?'}</h1>
                <p className="ts-auth-description">
                    {sent
                        ? 'If that email has an account, a reset link is on its way. It expires in 60 minutes.'
                        : 'Enter the email you signed up with and we’ll send you a link to choose a new one.'}
                </p>
                <Form action="/forgot-password" method="post" className="sk-reset-form" resetOnSuccess>
                    {({ errors, processing }) => (
                        <>
                            <label className="ts-field">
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
                                    <span role="alert" className="ts-error">
                                        {errors.email}
                                    </span>
                                )}
                            </label>
                            <button disabled={processing} className="ts-button ts-primary ts-full">
                                {processing ? 'Sending…' : sent ? 'Send another link' : 'Send reset link'}
                            </button>
                        </>
                    )}
                </Form>
                <Link href="/login" className="ts-invitation-back">
                    <ArrowLeft size={15} />
                    Back to login
                </Link>
            </main>
        </div>
    );
}
