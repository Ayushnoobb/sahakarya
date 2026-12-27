import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { BellRinging, ChatsCircle, IdentificationBadge, Kanban, UsersThree } from '@phosphor-icons/react';
import Brand from '@/components/ui/Brand';
import LoginFormContainer from '@/components/pages/welcome/LoginFormContainer';
import RegisterUserFormContainer from '@/components/pages/welcome/RegisterUserFormContainer';

const highlights = [
    { icon: Kanban, title: 'Boards that move with you', detail: 'Tasks with comments, files and a calendar.' },
    {
        icon: ChatsCircle,
        title: 'Conversations beside the work',
        detail: 'Channels, direct messages and file sharing.',
    },
    {
        icon: IdentificationBadge,
        title: 'An HR desk for your organization',
        detail: 'Shifts, attendance, leave and payslips.',
    },
    { icon: BellRinging, title: 'Nudges at the right time', detail: 'Notifications, reminders and email digests.' },
    { icon: UsersThree, title: 'One account, every team', detail: 'Switch workspaces without signing out.' },
];

type Props = { invitation?: { email: string; teamName: string; registered: boolean }; joining?: { teamName: string } };

export default function Welcome({ invitation, joining }: Props) {
    const startRegistering = usePage().url.includes('mode=register') || (!!joining && !invitation);
    const [chosen, setRegistering] = useState(startRegistering);
    const registering = invitation ? !invitation.registered : chosen;
    return (
        <div className="teamspace sa-auth">
            <Head
                title={`${invitation ? `Join ${invitation.teamName}` : registering ? 'Create account' : 'Log in'} · Sahakarya`}
            />
            <div className="sa-auth-panel">
                <aside className="sa-auth-intro">
                    <div className="sa-auth-glow" aria-hidden="true" />
                    <Link href="/" aria-label="Sahakarya home">
                        <Brand size={34} />
                    </Link>
                    <div className="sa-auth-intro-heading">
                        <span className="sa-auth-label">सहकार्य · working together</span>
                        <h2>
                            Make room for
                            <br />
                            <em>your team.</em>
                        </h2>
                        <p>Projects, conversations and people operations in one calm, shared workspace.</p>
                    </div>
                    <ul className="sa-auth-path">
                        {highlights.map((item) => (
                            <li key={item.title}>
                                <span>
                                    <item.icon size={19} />
                                </span>
                                <div>
                                    <h3>{item.title}</h3>
                                    <p>{item.detail}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="sa-auth-preview" aria-hidden="true">
                        <div>
                            <i style={{ background: '#22c55e' }} />
                            <b>Ship onboarding flow</b>
                            <small>Completed</small>
                        </div>
                        <div>
                            <i style={{ background: '#7b6ef9' }} />
                            <b>#general · Hero draft is up</b>
                            <small>New message</small>
                        </div>
                        <div>
                            <i style={{ background: '#f59e0b' }} />
                            <b>Annual leave · 3 days</b>
                            <small>Approved</small>
                        </div>
                    </div>
                </aside>
                <main className="sa-auth-main">
                    <Link href="/" className="sa-auth-mobile-brand" aria-label="Sahakarya home">
                        <Brand size={32} />
                    </Link>
                    <div className="sa-auth-form">
                        {invitation && (
                            <header>
                                <h1>Join {invitation.teamName}</h1>
                                <p className="ts-auth-description">
                                    You were invited as <strong>{invitation.email}</strong>.
                                </p>
                            </header>
                        )}
                        {!invitation && (
                            <div className="sa-auth-tabs" role="group" aria-label="Account">
                                <button type="button" aria-pressed={!registering} onClick={() => setRegistering(false)}>
                                    Log in
                                </button>
                                <button type="button" aria-pressed={registering} onClick={() => setRegistering(true)}>
                                    Create account
                                </button>
                            </div>
                        )}
                        {joining && !invitation && (
                            <div role="status" className="sa-invitation-notice">
                                <strong>You’re joining {joining.teamName}</strong>
                                <p>Create an account or log in and you’ll be added to the team right away.</p>
                            </div>
                        )}
                        <div className="sa-auth-fade" key={registering ? 'register' : 'login'}>
                            {registering ? (
                                <RegisterUserFormContainer onLogin={() => setRegistering(false)} />
                            ) : (
                                <LoginFormContainer onRegister={() => setRegistering(true)} />
                            )}
                        </div>
                    </div>
                    <p className="sa-auth-footer">One account. Multiple teams.</p>
                </main>
            </div>
        </div>
    );
}
