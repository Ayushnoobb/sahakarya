import { useCalendar } from '@/lib/calendar';
import { ChatsCircle, DownloadSimple } from '@phosphor-icons/react';
import { Fragment, useLayoutEffect, useRef } from 'react';
import AssigneeAvatar from '@/components/pages/projects/AssigneeAvatar';
import { fileSize } from '@/components/pages/projects/TaskDiscussion';
import { clockTime, dayLabel, sameDay, useTimeZone } from '@/lib/dates';
import { file, fileLink } from '@/lib/ui';
import { withMentions } from '@/components/ui/Mentions';
import { cn } from '@/lib/utils';
import type { ChatMember, ChatMessage } from './types';

const groupingWindow = 5 * 60 * 1000;

export default function MessageHistory({
    base,
    messages,
    userId,
    people,
    hasOlder,
    loadingOlder,
    onOlder,
}: {
    base: string;
    messages: ChatMessage[];
    userId?: number;
    people: ChatMember[];
    hasOlder: boolean;
    loadingOlder: boolean;
    onOlder: () => Promise<void>;
}) {
    const calendar = useCalendar();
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
            className="min-h-0 flex-1 overflow-y-auto px-2 pt-3 pb-4"
            ref={viewport}
            onScroll={() => {
                const el = viewport.current;
                if (el) nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
            }}
        >
            {hasOlder && (
                <button
                    type="button"
                    className="mx-auto mt-0 mb-4 block cursor-pointer rounded-full bg-surface-2 px-3.5 py-1.5 text-ink-2 disabled:cursor-wait disabled:opacity-55"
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
                <div className="flex flex-col items-center px-0 py-[70px] text-center text-brand">
                    <ChatsCircle size={34} aria-hidden="true" />
                    <h2 className="m-0 mt-3 text-[16px] font-semibold tracking-[-0.15px] text-ink">
                        Start the conversation
                    </h2>
                    <p className="mt-2 text-[13px] text-ink-3">Send the first message to your teammates.</p>
                </div>
            )}
            <ol className="list-none p-0" aria-label="Messages" aria-live="polite" aria-relevant="additions">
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
                                <li
                                    className="mx-3 mt-[18px] mb-1.5 flex items-center gap-3.5 text-[12px] font-semibold text-ink-3 before:h-px before:flex-1 before:bg-line before:content-[''] after:h-px after:flex-1 after:bg-line after:content-['']"
                                    role="separator"
                                    suppressHydrationWarning
                                >
                                    <span className="rounded-full border border-line bg-surface px-[11px] py-[3px]">
                                        {dayLabel(message.created_at, timeZone, calendar)}
                                    </span>
                                </li>
                            )}
                            <li
                                className={cn(
                                    'group mt-3 flex items-start gap-3 rounded-[10px] px-3 py-[3px] [transition:background_0.1s] hover:bg-surface-2',
                                    '[&>[role=img]]:mx-0 [&>[role=img]]:mt-0.5 [&>[role=img]]:mb-0 [&>[role=img]]:size-9 [&>[role=img]]:rounded-[11px] [&>[role=img]]:text-[12px]',
                                    continued && 'mt-0',
                                )}
                            >
                                {continued ? (
                                    <time
                                        className="invisible w-9 shrink-0 pt-1.5 text-center text-[9.5px] leading-none text-ink-4 group-hover:visible"
                                        dateTime={message.created_at}
                                        suppressHydrationWarning
                                    >
                                        {clockTime(message.created_at, timeZone)}
                                    </time>
                                ) : (
                                    <AssigneeAvatar name={message.user.name} />
                                )}
                                <div className="min-w-0 flex-1">
                                    {!continued && (
                                        <header className="flex flex-wrap items-baseline gap-2">
                                            <strong className="text-[14px] font-[650]">{message.user.name}</strong>
                                            {own && (
                                                <span className="rounded-[5px] bg-tint px-1.5 py-0 text-[10.5px] font-semibold text-brand-ink [:root:not([data-theme='dark'])_&]:bg-[#dff3a9]">
                                                    you
                                                </span>
                                            )}
                                            <time
                                                className="text-[11.5px] text-ink-4"
                                                dateTime={message.created_at}
                                                title={message.created_at}
                                                suppressHydrationWarning
                                            >
                                                {clockTime(message.created_at, timeZone)}
                                            </time>
                                        </header>
                                    )}
                                    {message.body && (
                                        <p className="mt-px text-[14.5px] leading-[1.55] [overflow-wrap:anywhere] whitespace-pre-wrap text-ink">
                                            {withMentions(message.body, people)}
                                        </p>
                                    )}
                                    {message.file_name && (
                                        <a
                                            className={cn(file, fileLink)}
                                            href={`${base}/messages/${message.id}/file`}
                                            download
                                        >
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
