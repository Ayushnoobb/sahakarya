import { useLayoutEffect, useRef } from 'react';
import AssigneeAvatar from '@/components/pages/projects/AssigneeAvatar';
import type { ChatMessage } from './types';

export default function MessageHistory({
    messages,
    hasOlder,
    loadingOlder,
    onOlder,
}: {
    messages: ChatMessage[];
    hasOlder: boolean;
    loadingOlder: boolean;
    onOlder: () => Promise<void>;
}) {
    const viewport = useRef<HTMLDivElement>(null);
    const nearBottom = useRef(true);
    const previousLast = useRef<number | null>(null);
    const olderHeight = useRef<number | null>(null);
    useLayoutEffect(() => {
        const element = viewport.current;
        if (!element) return;
        if (olderHeight.current !== null && !loadingOlder) {
            element.scrollTop += element.scrollHeight - olderHeight.current;
            olderHeight.current = null;
        } else if (previousLast.current === null || nearBottom.current) element.scrollTop = element.scrollHeight;
        previousLast.current = messages.at(-1)?.id ?? 0;
    }, [messages, loadingOlder]);
    return (
        <div
            className="ts-message-history"
            ref={viewport}
            onScroll={() => {
                const el = viewport.current;
                if (el) nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
            }}
        >
            {hasOlder && (
                <button
                    type="button"
                    className="ts-chat-load"
                    disabled={loadingOlder}
                    onClick={() => {
                        olderHeight.current = viewport.current?.scrollHeight ?? null;
                        void onOlder();
                    }}
                >
                    {loadingOlder ? 'Loading…' : 'Load earlier messages'}
                </button>
            )}
            {!messages.length && (
                <div className="ts-chat-empty">
                    <h2>Start the conversation</h2>
                    <p>Send the first message to your teammates.</p>
                </div>
            )}
            <ol aria-label="Messages" aria-live="polite" aria-relevant="additions">
                {messages.map((message) => (
                    <li key={message.id} className="ts-chat-message">
                        <AssigneeAvatar name={message.user.name} />
                        <div>
                            <header>
                                <strong>{message.user.name}</strong>
                                <time dateTime={message.created_at} title={message.created_at}>
                                    {message.created_at.slice(0, 10)} {message.created_at.slice(11, 16)} UTC
                                </time>
                            </header>
                            <p>{message.body}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
}
