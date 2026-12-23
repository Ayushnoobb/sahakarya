import { Hash, ChatCircle } from '@phosphor-icons/react';
import useReadPosition from './useReadPosition';
import useConversation from './useConversation';
import MessageHistory from './MessageHistory';
import MessageComposer from './MessageComposer';
import type { ChatProps } from './types';
export type { ChatProps } from './types';

export default function ChatContent({ team, room, messages, hasOlder }: ChatProps) {
    const base = `/teams/${team.id}/chats/${room.id}`;
    const chat = useConversation(base, room.id, messages, hasOlder);
    useReadPosition(base, chat.messages.at(-1)?.id ?? 0);
    return (
        <section className="ts-chat-panel">
            <header className="ts-chat-header">
                <div>
                    {room.kind === 'channel' ? <Hash size={23} /> : <ChatCircle size={23} />}
                    <div>
                        <h1>{room.name}</h1>
                        <p>{room.kind === 'channel' ? `${room.memberCount} members` : 'Private conversation'}</p>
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
                messages={chat.messages}
                hasOlder={chat.hasOlder}
                loadingOlder={chat.loadingOlder}
                onOlder={chat.older}
            />
            <MessageComposer base={base} onSent={(message) => chat.merge([message])} />
        </section>
    );
}
