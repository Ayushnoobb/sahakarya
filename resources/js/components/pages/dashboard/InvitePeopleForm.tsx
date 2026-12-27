import { Form } from '@inertiajs/react';
import { EnvelopeSimple, X } from '@phosphor-icons/react';
import { button, buttonPrimary, errorText, field, iconButton } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Team } from '@/types/teams';

export default function InvitePeopleForm({
    team,
    onClose,
    canManageRoles,
}: {
    team: Team;
    onClose: () => void;
    canManageRoles?: boolean;
}) {
    return (
        <section
            id="invite-panel"
            className="mb-[26px] rounded-[14px] border border-tint-3 p-[23px] [background:radial-gradient(120%_140%_at_100%_0%,color-mix(in_srgb,#06b6d4_14%,transparent),transparent_60%),var(--tint)]"
        >
            <div className="flex items-start justify-between gap-[15px]">
                <div>
                    <h2 className="m-0 text-[15px] font-semibold tracking-[-0.15px]">Invite someone to {team.name}</h2>
                    <p className="mt-[5px] text-[12px] text-ink-3">They’ll get a link to join, valid for seven days.</p>
                </div>
                <button className={iconButton} aria-label="Close invitation form" onClick={() => onClose()}>
                    <X size={18} />
                </button>
            </div>
            <Form action={`/teams/${team.id}/invitations`} method="post" resetOnSuccess>
                {({ processing, errors }) => (
                    <>
                        <div className="mt-5 flex items-end gap-3 max-[760px]:flex-col max-[760px]:items-stretch">
                            <label className={cn(field, 'flex-1')}>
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
                            <label className={cn(field, 'flex-1')}>
                                <span>Workspace role</span>
                                <select name="role" defaultValue="member" aria-invalid={!!errors.role}>
                                    <option value="member">Member</option>
                                    <option value="guest">Guest</option>
                                    {canManageRoles && <option value="admin">Admin</option>}
                                </select>
                            </label>
                            <button className={cn(button, buttonPrimary, 'min-h-[41px]')} disabled={processing}>
                                <EnvelopeSimple size={17} />
                                {processing ? 'Sending…' : 'Send invitation'}
                            </button>
                        </div>
                        {errors.email && (
                            <p id="invite-error" role="alert" className={errorText}>
                                {errors.email}
                            </p>
                        )}
                        {errors.role && (
                            <p role="alert" className={errorText}>
                                {errors.role}
                            </p>
                        )}
                    </>
                )}
            </Form>
        </section>
    );
}
