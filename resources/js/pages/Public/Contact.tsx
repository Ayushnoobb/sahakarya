import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from '@phosphor-icons/react';
import PublicLayout from '@/layouts/PublicLayout';

const next = [
    'Your note goes straight to the team’s inbox.',
    'A person reads it and replies to the address you give.',
    'If you asked for a demo, we’ll suggest a time.',
];

export default function Contact({ topics }: { topics: string[] }) {
    const sent = !!usePage().flash.status;
    return (
        <PublicLayout>
            <Head title="Contact · Sahakarya" />
            <section className="pb-contact">
                <div className="pb-contact-copy">
                    <p className="pb-entry">Contact · answered by people</p>
                    <h1>Write to us.</h1>
                    <p className="pb-lead">
                        Questions, a demo for your team, something that broke, or an idea — all of it lands in the same
                        inbox.
                    </p>
                    <ol className="pb-next">
                        {next.map((line, index) => (
                            <li key={line}>
                                <span>{index + 1}</span>
                                {line}
                            </li>
                        ))}
                    </ol>
                    <p className="pb-aside">
                        Locked out of your account? <Link href="/forgot-password">Reset your password</Link> instead —
                        it’s faster.
                    </p>
                </div>
                <div className="pb-form" data-reveal>
                    {sent && (
                        <p role="status" className="pb-sent">
                            Received. We’ll reply by email.
                        </p>
                    )}
                    <Form action="/contact" method="post" resetOnSuccess options={{ preserveScroll: true }}>
                        {({ errors, processing }) => (
                            <>
                                <label>
                                    <span>Your name</span>
                                    <input
                                        name="name"
                                        required
                                        maxLength={100}
                                        autoComplete="name"
                                        aria-invalid={!!errors.name}
                                    />
                                    {errors.name && <em role="alert">{errors.name}</em>}
                                </label>
                                <label>
                                    <span>Email to reply to</span>
                                    <input
                                        name="email"
                                        type="email"
                                        required
                                        maxLength={255}
                                        autoComplete="email"
                                        aria-invalid={!!errors.email}
                                    />
                                    {errors.email && <em role="alert">{errors.email}</em>}
                                </label>
                                <fieldset>
                                    <legend>What’s it about?</legend>
                                    {topics.map((topic, index) => (
                                        <label key={topic} className="pb-choice">
                                            <input
                                                type="radio"
                                                name="topic"
                                                value={topic}
                                                defaultChecked={index === 0}
                                            />
                                            <span>{topic}</span>
                                        </label>
                                    ))}
                                    {errors.topic && <em role="alert">{errors.topic}</em>}
                                </fieldset>
                                <label>
                                    <span>Message</span>
                                    <textarea
                                        name="message"
                                        required
                                        rows={5}
                                        minLength={10}
                                        maxLength={3000}
                                        aria-invalid={!!errors.message}
                                    />
                                    {errors.message && <em role="alert">{errors.message}</em>}
                                </label>
                                <label className="pb-trap" aria-hidden="true">
                                    Website
                                    <input name="website" tabIndex={-1} autoComplete="off" />
                                </label>
                                <button disabled={processing} className="pb-button is-large">
                                    {processing ? 'Sending…' : 'Send it'} <ArrowRight size={18} weight="bold" />
                                </button>
                            </>
                        )}
                    </Form>
                </div>
            </section>
        </PublicLayout>
    );
}
