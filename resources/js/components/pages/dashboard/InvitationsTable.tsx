import { Form } from '@inertiajs/react';
import { EnvelopeSimple } from '@phosphor-icons/react';
import { shortDate, useTimeZone } from '@/lib/dates';
import type { Invitation } from './types';

export default function InvitationsTable({ teamId, invitations }: { teamId: number; invitations: Invitation[] }) {
    const timeZone = useTimeZone();
    return (
        <div className="ts-table-wrap">
            <table className="ts-table">
                <thead>
                    <tr>
                        <th>Email address</th>
                        <th>Valid until</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {invitations.map((invitation) => (
                        <tr key={invitation.id}>
                            <td>
                                <div className="ts-person">
                                    <span className="ts-avatar">
                                        <EnvelopeSimple size={18} />
                                    </span>
                                    <strong>{invitation.email}</strong>
                                </div>
                            </td>
                            <td suppressHydrationWarning>{shortDate(invitation.expires_at, timeZone)}</td>
                            <td>
                                <Form action={`/teams/${teamId}/invitations`} method="post">
                                    {({ processing, errors }) => (
                                        <>
                                            <input type="hidden" name="email" value={invitation.email} />
                                            <button className="ts-text-button" disabled={processing}>
                                                {processing ? 'Sending…' : 'Send new link'}
                                            </button>
                                            {errors.email && (
                                                <p role="alert" className="ts-error">
                                                    {errors.email}
                                                </p>
                                            )}
                                        </>
                                    )}
                                </Form>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
