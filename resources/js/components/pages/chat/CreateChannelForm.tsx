import { Form } from '@inertiajs/react';
import Avatar from '@/components/ui/Avatar';
import FormModal from '@/components/ui/FormModal';
import type { ChatMember } from './types';

export default function CreateChannelForm({
    teamId,
    members,
    onClose,
}: {
    teamId: number;
    members: ChatMember[];
    onClose: () => void;
}) {
    return (
        <FormModal
            id="create-channel"
            title="New channel"
            description="Choose the teammates who can read and send messages here. You’re included automatically."
            onClose={onClose}
        >
            <Form action={`/teams/${teamId}/channels`} method="post" className="ts-project-form" onSuccess={onClose}>
                {({ errors, processing }) => (
                    <>
                        <label className="ts-field">
                            <span>Channel name</span>
                            <input
                                name="name"
                                required
                                maxLength={80}
                                placeholder="e.g. Design team"
                                aria-invalid={!!errors.name}
                            />
                        </label>
                        {errors.name && (
                            <p className="ts-error" role="alert">
                                {errors.name}
                            </p>
                        )}
                        <fieldset className="ts-chat-member-picker" disabled={processing}>
                            <legend>Members</legend>
                            {members.length ? (
                                members.map((member) => (
                                    <label key={member.id}>
                                        <input type="checkbox" name="user_ids[]" value={member.id} />
                                        <Avatar name={member.name} size="sm" />
                                        <span>{member.name}</span>
                                    </label>
                                ))
                            ) : (
                                <p className="ts-caption">Invite teammates to your workspace to add them here.</p>
                            )}
                        </fieldset>
                        {Object.entries(errors)
                            .filter(([key]) => key.startsWith('user_ids'))
                            .map(([key, value]) => (
                                <p key={key} className="ts-error" role="alert">
                                    {value}
                                </p>
                            ))}
                        <div className="ts-project-form-actions">
                            <button type="submit" className="ts-button ts-primary" disabled={processing}>
                                {processing ? 'Creating…' : 'Create channel'}
                            </button>
                            <button type="button" className="ts-button" onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
