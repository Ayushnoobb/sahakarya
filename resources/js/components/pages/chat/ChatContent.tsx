import { usePage } from '@inertiajs/react';
import { Hash } from '@phosphor-icons/react';
import Avatar from '@/components/ui/Avatar';
import type { TeamPageProps } from '@/types/teams';
import useReadPosition from './useReadPosition';
import useConversation from './useConversation';
import MessageHistory from './MessageHistory';
import MessageComposer from './MessageComposer';
import type { ChatProps } from './types';
export type { ChatProps } from './types';

export default function ChatContent({ team, room, messages, hasOlder }: ChatProps) {
    const { auth } = usePage<TeamPageProps>().props;
    const base = `/teams/${team.id}/chats/${room.id}`;
    const chat = useConversation(base, room.id, messages, hasOlder);
    useReadPosition(base, chat.messages.at(-1)?.id ?? 0);
    return (
        <section className="ts-chat-panel">
            <header className="ts-chat-header">
                <div>
                    {room.kind === 'channel' ? (
                        <span className="sk-channel-glyph">
                            <Hash size={19} weight="bold" />
                        </span>
                    ) : (
                        <Avatar name={room.name} size="lg" />
                    )}
                    <div>
                        <h1>{room.name}</h1>
                        <p>
                            {room.kind === 'channel'
                                ? `${room.memberCount} ${room.memberCount === 1 ? 'member' : 'members'}`
                                : 'Private conversation'}
                        </p>
                    </div>
                </div>
                <span
                    className={`ts-chat-connection ${chat.status === 'connected' ? 'is-connected' : ''}`}
                    role="status"
                >
                    {chat.status === 'connected' ? 'Live' : 'Reconnecting…'}
                </span>
            </header>
            {chat.error && (
                <div className="ts-chat-notice" role="alert">
                    {chat.error}
                    <button type="button" onClick={() => void chat.sync()}>
                        Retry
                    </button>
                </div>
            )}
            <MessageHistory
                base={base}
                messages={chat.messages}
                userId={auth?.id}
                hasOlder={chat.hasOlder}
                loadingOlder={chat.loadingOlder}
                onOlder={chat.older}
            />
            <MessageComposer base={base} onSent={(message) => chat.merge([message])} />
        </section>
    );
}
