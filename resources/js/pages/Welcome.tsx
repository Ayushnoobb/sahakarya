import { useState } from 'react';
import { Head } from '@inertiajs/react';
import { SahakaryaBrand } from '@/layouts/TeamLayout';
import LoginFormContainer from '@/components/pages/welcome/LoginFormContainer';
import RegisterUserFormContainer from '@/components/pages/welcome/RegisterUserFormContainer';

export default function Welcome({ invitation }: { invitation?: { email: string; teamName: string } }) {
    const [registering, setRegistering] = useState(false);
    return (
        <div className="teamspace sa-auth">
            <Head title={`${registering ? 'Create account' : 'Log in'} · Sahakarya`} />
            <header className="sa-auth-header">
                <SahakaryaBrand />
                <span>Your team’s shared workspace</span>
            </header>
            <div className="sa-auth-panel">
                <aside className="sa-auth-intro">
                    <div className="sa-auth-intro-heading">
                        <span className="sa-auth-label">Work starts with people.</span>
                        <h2>
                            Make room
                            <br />
                            for your team.
                        </h2>
                        <p>
                            One account for the teams you build
                            <br className="sa-desktop-break" /> and the people you work with.
                        </p>
                    </div>
                    <div className="sa-auth-path">
                        <div>
                            <span className="sa-path-dot sa-path-indigo" />
                            <h3>Create your space</h3>
                            <p>Start a team and make it your own.</p>
                        </div>
                        <div>
                            <span className="sa-path-dot sa-path-cyan" />
                            <h3>Find your people</h3>
                            <p>Join an existing team with its code.</p>
                        </div>
                        <div>
                            <span className="sa-path-dot sa-path-orange" />
                            <h3>Bring everyone in</h3>
                            <p>Invite teammates by email.</p>
                        </div>
                    </div>
                    <div className="sa-auth-intro-footer">
                        <span />
                        Built for working together.
                    </div>
                </aside>
                <main className="sa-auth-main">
                    <div className="sa-auth-form">
                        {invitation && (
                            <div role="status" className="sa-invitation-notice">
                                <strong>An invitation to {invitation.teamName}</strong>
                                <p>Sign in or create an account with {invitation.email} to join.</p>
                            </div>
                        )}
                        {registering ? (
                            <RegisterUserFormContainer onLogin={() => setRegistering(false)} />
                        ) : (
                            <LoginFormContainer onRegister={() => setRegistering(true)} />
                        )}
                    </div>
                </main>
            </div>
            <footer className="sa-auth-footer">
                Sahakarya<span>One account. Multiple teams.</span>
            </footer>
        </div>
    );
}
