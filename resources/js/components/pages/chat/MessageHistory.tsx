import { ChatsCircle, DownloadSimple } from '@phosphor-icons/react';
import { Fragment, useLayoutEffect, useRef } from 'react';
import AssigneeAvatar from '@/components/pages/projects/AssigneeAvatar';
import { fileSize } from '@/components/pages/projects/TaskDiscussion';
import { clockTime, dayLabel, sameDay, useTimeZone } from '@/lib/dates';
import type { ChatMessage } from './types';

const groupingWindow = 5 * 60 * 1000;

export default function MessageHistory({
    base,
    messages,
    userId,
    hasOlder,
    loadingOlder,
    onOlder,
}: {
    base: string;
    messages: ChatMessage[];
    userId?: number;
    hasOlder: boolean;
    loadingOlder: boolean;
    onOlder: () => Promise<void>;
}) {
    const timeZone = useTimeZone();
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
                    <ChatsCircle size={34} aria-hidden="true" />
                    <h2>Start the conversation</h2>
                    <p>Send the first message to your teammates.</p>
                </div>
            )}
            <ol aria-label="Messages" aria-live="polite" aria-relevant="additions">
                {messages.map((message, index) => {
                    const previous = messages[index - 1];
                    const newDay = !previous || !sameDay(previous.created_at, message.created_at, timeZone);
                    const continued =
                        !newDay &&
                        previous.user_id === message.user_id &&
                        Date.parse(message.created_at) - Date.parse(previous.created_at) < groupingWindow;
                    const own = message.user_id === userId;
                    return (
                        <Fragment key={message.id}>
                            {newDay && (
                                <li className="sk-chat-day" role="separator" suppressHydrationWarning>
                                    <span>{dayLabel(message.created_at, timeZone)}</span>
                                </li>
                            )}
                            <li className={`ts-chat-message${continued ? ' is-continued' : ''}${own ? ' is-own' : ''}`}>
                                {continued ? (
                                    <time
                                        className="sk-chat-gutter-time"
                                        dateTime={message.created_at}
                                        suppressHydrationWarning
                                    >
                                        {clockTime(message.created_at, timeZone)}
                                    </time>
                                ) : (
                                    <AssigneeAvatar name={message.user.name} />
                                )}
                                <div>
                                    {!continued && (
                                        <header>
                                            <strong>{message.user.name}</strong>
                                            {own && <span className="sk-chat-you">you</span>}
                                            <time
                                                dateTime={message.created_at}
                                                title={message.created_at}
                                                suppressHydrationWarning
                                            >
                                                {clockTime(message.created_at, timeZone)}
                                            </time>
                                        </header>
                                    )}
                                    {message.body && <p>{message.body}</p>}
                                    {message.file_name && (
                                        <a className="sk-file" href={`${base}/messages/${message.id}/file`} download>
                                            <DownloadSimple size={15} aria-hidden="true" />
                                            <b>{message.file_name}</b>
                                            <small>{fileSize(message.file_size ?? 0)}</small>
                                        </a>
                                    )}
                                </div>
                            </li>
                        </Fragment>
                    );
                })}
            </ol>
        </div>
    );
}
