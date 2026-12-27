import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from '@phosphor-icons/react';
import PublicLayout, { aside, asideLink, buttonLarge, entry, lead, pageTitle } from '@/layouts/PublicLayout';

const next = [
    'Your note goes straight to the team’s inbox.',
    'A person reads it and replies to the address you give.',
    'If you asked for a demo, we’ll suggest a time.',
];

const label = 'block font-mono text-[12px] tracking-[0.06em] text-[color:var(--pen-2)] uppercase';
const control =
    'mt-2 w-full resize-y rounded-[14px] border border-[color:var(--rule)] bg-[var(--paper)] px-[15px] py-[13px] text-[16.5px] text-[color:var(--pen)] outline-0 [transition:border-color_0.2s,box-shadow_0.2s] focus:border-[color:var(--hot)] focus:[box-shadow:0_0_0_4px_color-mix(in_srgb,var(--hot)_18%,transparent)] aria-invalid:border-[color:var(--hot)]';
const problem = 'mt-1.5 block text-[13.5px] font-semibold text-[color:var(--hot)] not-italic';

export default function Contact({ topics }: { topics: string[] }) {
    const sent = !!usePage().flash.status;
    return (
        <PublicLayout>
            <Head title="Contact · Sahakarya" />
            <section className="mx-auto grid max-w-[var(--pb-max)] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[clamp(32px,6vw,96px)] px-[var(--pb-pad)] pt-[clamp(48px,7vw,96px)] max-[980px]:grid-cols-[1fr]">
                <div>
                    <p className={entry}>Contact · answered by people</p>
                    <h1 className={pageTitle}>Write to us.</h1>
                    <p className={lead}>
                        Questions, a demo for your team, something that broke, or an idea — all of it lands in the same
                        inbox.
                    </p>
                    <ol className="mt-11 border-t border-[color:var(--rule)]">
                        {next.map((line, index) => (
                            <li
                                key={line}
                                className="flex gap-[18px] border-b border-[color:var(--hair)] py-4 text-[16px]"
                            >
                                <span className="font-mono text-[13px] text-[color:var(--hot)]">{index + 1}</span>
                                {line}
                            </li>
                        ))}
                    </ol>
                    <p className={aside}>
                        Locked out of your account?{' '}
                        <Link href="/forgot-password" className={asideLink}>
                            Reset your password
                        </Link>{' '}
                        instead — it’s faster.
                    </p>
                </div>
                <div
                    className="rounded-[28px] bg-[var(--paper-2)] p-[clamp(24px,3vw,40px)] [box-shadow:var(--soft)]"
                    data-reveal
                >
                    {sent && (
                        <p
                            role="status"
                            className="mb-[26px] rounded-[14px] bg-[color-mix(in_srgb,var(--hot)_16%,var(--paper))] px-4 py-[14px] font-[650] text-[color:var(--pen)]"
                        >
                            Received. We’ll reply by email.
                        </p>
                    )}
                    <Form
                        action="/contact"
                        method="post"
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        className="grid gap-[26px]"
                    >
                        {({ errors, processing }) => (
                            <>
                                <label>
                                    <span className={label}>Your name</span>
                                    <input
                                        className={control}
                                        name="name"
                                        required
                                        maxLength={100}
                                        autoComplete="name"
                                        aria-invalid={!!errors.name}
                                    />
                                    {errors.name && (
                                        <em role="alert" className={problem}>
                                            {errors.name}
                                        </em>
                                    )}
                                </label>
                                <label>
                                    <span className={label}>Email to reply to</span>
                                    <input
                                        className={control}
                                        name="email"
                                        type="email"
                                        required
                                        maxLength={255}
                                        autoComplete="email"
                                        aria-invalid={!!errors.email}
                                    />
                                    {errors.email && (
                                        <em role="alert" className={problem}>
                                            {errors.email}
                                        </em>
                                    )}
                                </label>
                                <fieldset className="flex flex-wrap gap-2 border-0 p-0">
                                    <legend className={`${label} mb-3`}>What’s it about?</legend>
                                    {topics.map((topic, index) => (
                                        <label key={topic}>
                                            <input
                                                className="peer absolute opacity-0"
                                                type="radio"
                                                name="topic"
                                                value={topic}
                                                defaultChecked={index === 0}
                                            />
                                            <span className="block cursor-pointer rounded-full border border-[color:var(--rule)] px-4 py-[9px] font-sans text-[14.5px] font-semibold tracking-normal text-[color:var(--pen)] normal-case [transition:background_0.2s,color_0.2s] peer-checked:bg-[var(--pen)] peer-checked:text-[color:var(--paper)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-[color:var(--hot)]">
                                                {topic}
                                            </span>
                                        </label>
                                    ))}
                                    {errors.topic && (
                                        <em role="alert" className={problem}>
                                            {errors.topic}
                                        </em>
                                    )}
                                </fieldset>
                                <label>
                                    <span className={label}>Message</span>
                                    <textarea
                                        className={control}
                                        name="message"
                                        required
                                        rows={5}
                                        minLength={10}
                                        maxLength={3000}
                                        aria-invalid={!!errors.message}
                                    />
                                    {errors.message && (
                                        <em role="alert" className={problem}>
                                            {errors.message}
                                        </em>
                                    )}
                                </label>
                                <label className="absolute left-[-9999px] h-0 overflow-hidden" aria-hidden="true">
                                    Website
                                    <input name="website" tabIndex={-1} autoComplete="off" />
                                </label>
                                <button
                                    disabled={processing}
                                    className={`${buttonLarge} justify-self-start font-normal!`}
                                >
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
