import { Form, Head, Link, usePage } from '@inertiajs/react';
import { EnvelopeSimple, Clock, ArrowLeft } from '@phosphor-icons/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';
import type { TeamPageProps } from '@/types/teams';

type Props = { teamName: string; email: string; token: string; expired: boolean; accepted: boolean };
export default function Invitation({ teamName, email, token, expired, accepted }: Props) {
    const { auth } = usePage<TeamPageProps>().props;
    const matches = auth?.email.toLowerCase() === email.toLowerCase();
    return (
        <div className="teamspace ts-invitation-page">
            <Head title={`Join ${teamName}`}>
                <meta name="referrer" content="no-referrer" />
            </Head>
            <header>
                <SahakaryaBrand />
            </header>
            <main className="ts-invitation-sheet">
                <div className="ts-envelope">{expired ? <Clock size={30} /> : <EnvelopeSimple size={30} />}</div>
                <h1>
                    {expired
                        ? 'This link has expired.'
                        : accepted
                          ? 'You’re part of the team.'
                          : 'You have a place here.'}
                </h1>
                <p className="ts-auth-description">
                    {expired
                        ? 'Ask the team owner to send you a new invitation.'
                        : `You’ve been invited to join ${teamName}.`}
                </p>
                <div className="ts-invitation-details">
                    <span className="ts-team-initial">{teamName.slice(0, 1).toUpperCase()}</span>
                    <div>
                        <strong>{teamName}</strong>
                        <span>Invitation for {email}</span>
                    </div>
                </div>
                {!expired && matches && (
                    <Form action={`/invitations/${token}/accept`} method="post">
                        {({ errors, processing }) => (
                            <>
                                {Object.entries(errors).map(([field, message]) => (
                                    <p key={field} role="alert" className="ts-error">
                                        {message}
                                    </p>
                                ))}
                                <button disabled={processing} className="ts-button ts-primary ts-full">
                                    {processing ? 'Joining…' : accepted ? 'Open workspace' : 'Accept invitation'}
                                </button>
                            </>
                        )}
                    </Form>
                )}
                {!expired && auth && !matches && (
                    <div>
                        <p role="alert" className="ts-error">
                            You’re signed in as {auth.email}. Log out and reopen this invitation with {email}.
                        </p>
                        <Form action="/logout" method="post">
                            {({ processing }) => (
                                <button className="ts-button ts-full" disabled={processing}>
                                    Log out
                                </button>
                            )}
                        </Form>
                    </div>
                )}
                <Link href={auth ? '/dashboard' : '/login'} className="ts-invitation-back">
                    <ArrowLeft size={15} />
                    {auth ? 'Back to workspace' : 'Back to login'}
                </Link>
            </main>
        </div>
    );
}
