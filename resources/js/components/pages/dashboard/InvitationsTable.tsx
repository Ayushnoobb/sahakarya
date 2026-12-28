import { useCalendar } from '@/lib/calendar';
import { Form } from '@inertiajs/react';
import { EnvelopeSimple } from '@phosphor-icons/react';
import { errorText, table, tableWrap } from '@/lib/ui';
import { shortDate, useTimeZone } from '@/lib/dates';
import type { Invitation } from './types';

export default function InvitationsTable({
    teamId,
    invitations,
    canManageRoles,
}: {
    teamId: number;
    invitations: Invitation[];
    canManageRoles?: boolean;
}) {
    const calendar = useCalendar();
    const timeZone = useTimeZone();
    return (
        <div className={tableWrap}>
            <table className={table}>
                <thead>
                    <tr>
                        <th>Email address</th>
                        <th>Role</th>
                        <th>Valid until</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {invitations.map((invitation) => (
                        <tr key={invitation.id}>
                            <td>
                                <div className="flex min-w-[210px] items-center gap-3">
                                    <span className="grid size-[35px] shrink-0 place-items-center rounded-full bg-surface-3 text-[11px] font-semibold text-ink-2">
                                        <EnvelopeSimple size={18} />
                                    </span>
                                    <strong className="block text-[13.5px] font-semibold [overflow-wrap:anywhere] text-ink">
                                        {invitation.email}
                                    </strong>
                                </div>
                            </td>
                            <td className="capitalize">{invitation.role}</td>
                            <td suppressHydrationWarning>{shortDate(invitation.expires_at, timeZone, calendar)}</td>
                            <td>
                                {(invitation.role !== 'admin' || canManageRoles) && (
                                    <Form action={`/teams/${teamId}/invitations`} method="post">
                                        {({ processing, errors }) => (
                                            <>
                                                <input type="hidden" name="email" value={invitation.email} />
                                                <button
                                                    className="cursor-pointer text-[12px] text-brand-ink underline underline-offset-[3px] disabled:cursor-wait disabled:opacity-55"
                                                    disabled={processing}
                                                >
                                                    {processing ? 'Sending…' : 'Send new link'}
                                                </button>
                                                {errors.email && (
                                                    <p role="alert" className={errorText}>
                                                        {errors.email}
                                                    </p>
                                                )}
                                            </>
                                        )}
                                    </Form>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
