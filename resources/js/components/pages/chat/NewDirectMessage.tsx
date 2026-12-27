import { router } from '@inertiajs/react';
import { useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import FormModal from '@/components/ui/FormModal';
import { caption, errorText, field } from '@/lib/ui';
import type { ChatMember } from './types';

export default function NewDirectMessage({
    teamId,
    members,
    onClose,
}: {
    teamId: number;
    members: ChatMember[];
    onClose: () => void;
}) {
    const [query, setQuery] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    function start(id: number) {
        setBusy(true);
        setError('');
        router.post(
            `/teams/${teamId}/direct-messages`,
            { user_id: id },
            {
                onSuccess: onClose,
                onError: () => setError('Could not start this chat. Please try again.'),
                onFinish: () => setBusy(false),
            },
        );
    }
    return (
        <FormModal
            id="new-direct-message"
            title="New message"
            description="Choose a member of this workspace."
            onClose={onClose}
        >
            <label className={field}>
                <span>Find a teammate</span>
                <input
                    type="search"
                    placeholder="Search by name…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
            </label>
            <div className="mx-0 my-[18px] max-h-[260px] overflow-y-auto">
                {members
                    .filter((member) => member.name.toLowerCase().includes(query.toLowerCase()))
                    .map((member) => (
                        <button
                            type="button"
                            className="flex w-full items-center gap-2.5 rounded-[10px] p-2.5 text-left text-[13px] font-medium hover:bg-surface-2 cursor-pointer disabled:cursor-wait disabled:opacity-55"
                            key={member.id}
                            disabled={busy}
                            onClick={() => start(member.id)}
                        >
                            <Avatar name={member.name} size="sm" />
                            {member.name}
                        </button>
                    ))}
                {members.length === 0 && <p className={caption}>No other team members yet.</p>}
            </div>
            {error && (
                <p className={errorText} role="alert">
                    {error}
                </p>
            )}
        </FormModal>
    );
}
