import { Form } from '@inertiajs/react';
import Avatar from '@/components/ui/Avatar';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonPrimary,
    caption,
    errorText,
    field,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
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
            <Form
                action={`/teams/${teamId}/channels`}
                method="post"
                className={cn(projectForm, projectFormInModal)}
                onSuccess={onClose}
            >
                {({ errors, processing }) => (
                    <>
                        <label className={field}>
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
                            <p className={errorText} role="alert">
                                {errors.name}
                            </p>
                        )}
                        <fieldset className="mx-0 my-[18px] max-h-[260px] overflow-y-auto" disabled={processing}>
                            <legend className="mb-2 text-[13px] font-semibold">Members</legend>
                            {members.length ? (
                                members.map((member) => (
                                    <label
                                        key={member.id}
                                        className="flex w-full items-center gap-2.5 rounded-[10px] p-2.5 text-left text-[13px] font-medium hover:bg-surface-2"
                                    >
                                        <input
                                            type="checkbox"
                                            name="user_ids[]"
                                            value={member.id}
                                            className="size-4 accent-brand"
                                        />
                                        <Avatar name={member.name} size="sm" />
                                        <span>{member.name}</span>
                                    </label>
                                ))
                            ) : (
                                <p className={caption}>Invite teammates to your workspace to add them here.</p>
                            )}
                        </fieldset>
                        {Object.entries(errors)
                            .filter(([key]) => key.startsWith('user_ids'))
                            .map(([key, value]) => (
                                <p key={key} className={errorText} role="alert">
                                    {value}
                                </p>
                            ))}
                        <div className={cn(projectFormActions, projectFormActionsInModal)}>
                            <button type="submit" className={cn(button, buttonPrimary)} disabled={processing}>
                                {processing ? 'Creating…' : 'Create channel'}
                            </button>
                            <button type="button" className={button} onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
