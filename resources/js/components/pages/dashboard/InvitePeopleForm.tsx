import { Form } from '@inertiajs/react';
import { EnvelopeSimple, X } from '@phosphor-icons/react';
import type { Team } from '@/types/teams';

export default function InvitePeopleForm({ team, onClose }: { team: Team; onClose: () => void }) {
    return (
        <section id="invite-panel" className="ts-invite-panel">
            <div className="ts-section-heading">
                <div>
                    <h2>Invite someone to {team.name}</h2>
                    <p>They’ll get a link to join, valid for seven days.</p>
                </div>
                <button className="ts-icon-button" aria-label="Close invitation form" onClick={() => onClose()}>
                    <X size={18} />
                </button>
            </div>
            <Form action={`/teams/${team.id}/invitations`} method="post" resetOnSuccess>
                {({ processing, errors }) => (
                    <>
                        <div className="ts-invite-form">
                            <label className="ts-field">
                                <span>Email address</span>
                                <input
                                    autoFocus
                                    name="email"
                                    type="email"
                                    required
                                    maxLength={255}
                                    placeholder="name@company.com"
                                    aria-invalid={!!errors.email}
                                    aria-describedby={errors.email ? 'invite-error' : undefined}
                                />
                            </label>
                            <button className="ts-button ts-primary" disabled={processing}>
                                <EnvelopeSimple size={17} />
                                {processing ? 'Sending…' : 'Send invitation'}
                            </button>
                        </div>
                        {errors.email && (
                            <p id="invite-error" role="alert" className="ts-error">
                                {errors.email}
                            </p>
                        )}
                    </>
                )}
            </Form>
        </section>
    );
}
