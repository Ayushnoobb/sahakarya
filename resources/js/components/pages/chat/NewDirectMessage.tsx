import { router } from '@inertiajs/react';
import { useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import FormModal from '@/components/ui/FormModal';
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
            <label className="ts-field">
                <span>Find a teammate</span>
                <input
                    type="search"
                    placeholder="Search by name…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
            </label>
            <div className="ts-chat-member-picker">
                {members
                    .filter((member) => member.name.toLowerCase().includes(query.toLowerCase()))
                    .map((member) => (
                        <button type="button" key={member.id} disabled={busy} onClick={() => start(member.id)}>
                            <Avatar name={member.name} size="sm" />
                            {member.name}
                        </button>
                    ))}
                {members.length === 0 && <p className="ts-caption">No other team members yet.</p>}
            </div>
            {error && (
                <p className="ts-error" role="alert">
                    {error}
                </p>
            )}
        </FormModal>
    );
}
