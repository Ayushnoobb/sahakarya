import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, Clock, LockKey } from '@phosphor-icons/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';

type Props = { token: string; email: string; expired: boolean };

export default function ResetPassword({ token, email, expired }: Props) {
    return (
        <div className="teamspace ts-invitation-page">
            <Head title="Choose a new password · Sahakarya">
                <meta name="referrer" content="no-referrer" />
            </Head>
            <header>
                <SahakaryaBrand />
            </header>
            <main className="ts-invitation-sheet">
                <div className="ts-envelope">{expired ? <Clock size={30} /> : <LockKey size={30} />}</div>
                <h1>{expired ? 'This link has expired.' : 'Choose a new password.'}</h1>
                <p className="ts-auth-description">
                    {expired
                        ? 'Reset links work once and last 60 minutes. Request a fresh one to continue.'
                        : 'You’ll be signed in straight away, and signed out everywhere else.'}
                </p>
                {expired ? (
                    <Link href="/forgot-password" className="ts-button ts-primary ts-full">
                        Request a new link
                    </Link>
                ) : (
                    <Form
                        action="/reset-password"
                        method="post"
                        className="sk-reset-form"
                        resetOnError={['password', 'password_confirmation']}
                    >
                        {({ errors, processing }) => (
                            <>
                                <input type="hidden" name="token" value={token} />
                                <label className="ts-field">
                                    <span>Email address</span>
                                    <input name="email" type="email" value={email} readOnly autoComplete="username" />
                                    {errors.email && (
                                        <span role="alert" className="ts-error">
                                            {errors.email}
                                        </span>
                                    )}
                                </label>
                                <label className="ts-field">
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
                                        <span role="alert" className="ts-error">
                                            {errors.password}
                                        </span>
                                    )}
                                </label>
                                <label className="ts-field">
                                    <span>Confirm new password</span>
                                    <input
                                        name="password_confirmation"
                                        type="password"
                                        required
                                        autoComplete="new-password"
                                        placeholder="Repeat your password"
                                    />
                                </label>
                                <button disabled={processing} className="ts-button ts-primary ts-full">
                                    {processing ? 'Saving…' : 'Reset password'}
                                </button>
                            </>
                        )}
                    </Form>
                )}
                <Link href="/login" className="ts-invitation-back">
                    <ArrowLeft size={15} />
                    Back to login
                </Link>
            </main>
        </div>
    );
}
