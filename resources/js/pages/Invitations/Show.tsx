import { Form, Head, Link, usePage } from '@inertiajs/react';
import { EnvelopeSimple, Clock, ArrowLeft } from '@phosphor-icons/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';
import { button, buttonPrimary, errorText, teamInitial } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';

type Props = { teamName: string; email: string; token: string; expired: boolean; accepted: boolean };
export default function Invitation({ teamName, email, token, expired, accepted }: Props) {
    const { auth } = usePage<TeamPageProps>().props;
    const matches = auth?.email.toLowerCase() === email.toLowerCase();
    return (
        <div className="teamspace flex flex-col items-center min-h-dvh py-8 px-5 bg-bg bg-[radial-gradient(40%_50%_at_12%_0%,color-mix(in_srgb,#06b6d4_16%,transparent),transparent_70%),radial-gradient(45%_55%_at_100%_100%,color-mix(in_srgb,#f97316_14%,transparent),transparent_70%),radial-gradient(50%_60%_at_60%_30%,color-mix(in_srgb,#6d3df5_12%,transparent),transparent_70%)]">
            <Head title={`Join ${teamName}`}>
                <meta name="referrer" content="no-referrer" />
            </Head>
            <header className="text-center">
                <SahakaryaBrand />
            </header>
            <main className="w-full max-w-[465px] m-auto p-10 border border-line rounded-[24px] bg-surface shadow-(--shadow-lg) text-center animate-[sk-rise_0.45s_var(--ease-out)_both] max-[760px]:py-[30px] max-[760px]:px-6">
                <div className="grid place-items-center w-16 h-16 mt-0 mx-auto mb-[26px] rounded-[20px] bg-[image:var(--brand-gradient)] text-white shadow-[0_14px_30px_-10px_#6d3df599]">
                    {expired ? <Clock size={30} /> : <EnvelopeSimple size={30} />}
                </div>
                <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                    {expired
                        ? 'This link has expired.'
                        : accepted
                          ? 'You’re part of the team.'
                          : 'You have a place here.'}
                </h1>
                <p className="mt-3 text-ink-3 text-[13px] leading-[1.7]">
                    {expired
                        ? 'Ask the team owner to send you a new invitation.'
                        : `You’ve been invited to join ${teamName}.`}
                </p>
                <div className="flex items-center gap-3 my-7 mx-0 p-[14px] border border-line rounded-[14px] bg-surface-2 text-left">
                    <span className={teamInitial}>{teamName.slice(0, 1).toUpperCase()}</span>
                    <div className="min-w-0">
                        <strong className="block text-[14.5px] [overflow-wrap:anywhere]">{teamName}</strong>
                        <span className="block text-ink-3 text-[12.5px] [overflow-wrap:anywhere]">
                            Invitation for {email}
                        </span>
                    </div>
                </div>
                {!expired && matches && (
                    <Form action={`/invitations/${token}/accept`} method="post">
                        {({ errors, processing }) => (
                            <>
                                {Object.entries(errors).map(([field, message]) => (
                                    <p key={field} role="alert" className={errorText}>
                                        {message}
                                    </p>
                                ))}
                                <button disabled={processing} className={cn(button, buttonPrimary, 'w-full')}>
                                    {processing ? 'Joining…' : accepted ? 'Open workspace' : 'Accept invitation'}
                                </button>
                            </>
                        )}
                    </Form>
                )}
                {!expired && auth && !matches && (
                    <div>
                        <p role="alert" className={errorText}>
                            You’re signed in as {auth.email}. Log out and reopen this invitation with {email}.
                        </p>
                        <Form action="/logout" method="post">
                            {({ processing }) => (
                                <button className={cn(button, 'w-full')} disabled={processing}>
                                    Log out
                                </button>
                            )}
                        </Form>
                    </div>
                )}
                <Link
                    href={auth ? '/dashboard' : '/login'}
                    className="inline-flex items-center gap-[7px] mt-6 text-ink-3 text-[12px]"
                >
                    <ArrowLeft size={15} />
                    {auth ? 'Back to workspace' : 'Back to login'}
                </Link>
            </main>
        </div>
    );
}
