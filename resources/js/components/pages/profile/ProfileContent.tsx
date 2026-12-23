import { usePage } from '@inertiajs/react';
import type { TeamPageProps } from '@/types/teams';

export type ProfileProps = { teamId?: number };
export default function ProfileContent() {
    const { auth } = usePage<TeamPageProps>().props;
    return (
        <>
            <div className="ts-page-heading">
                <div>
                    <h1>Your profile</h1>
                    <p>Your account details across all your teams.</p>
                </div>
            </div>
            <section className="ts-profile-details" aria-label="Account details">
                <span className="ts-avatar ts-profile-large-avatar">{auth?.name.slice(0, 1).toUpperCase()}</span>
                <dl>
                    <div>
                        <dt>Full name</dt>
                        <dd>{auth?.name}</dd>
                    </div>
                    <div>
                        <dt>Email address</dt>
                        <dd>{auth?.email}</dd>
                    </div>
                </dl>
            </section>
        </>
    );
}
