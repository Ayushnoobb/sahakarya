import { usePage } from '@inertiajs/react';
import { Hash } from '@phosphor-icons/react';
import Avatar from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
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
        <section className="flex h-[calc(100dvh-100px)] min-h-[450px] flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-(--shadow-sm) max-[860px]:h-[calc(100dvh-60px)] max-[860px]:min-h-0 max-[860px]:rounded-none max-[860px]:border-0 max-[860px]:shadow-none">
            <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                    {room.kind === 'channel' ? (
                        <span className="grid size-[42px] place-items-center rounded-[12px] bg-tint text-brand-ink [:root:not([data-theme='dark'])_&]:bg-ink [:root:not([data-theme='dark'])_&]:text-white">
                            <Hash size={19} weight="bold" />
                        </span>
                    ) : (
                        <Avatar name={room.name} size="lg" />
                    )}
                    <div>
                        <h1 className="m-0 font-sans text-[16px] leading-[1.3] font-[650] tracking-[-0.2px] [overflow-wrap:anywhere]">
                            {room.name}
                        </h1>
                        <p className="mt-px text-[12px] text-ink-3">
                            {room.kind === 'channel'
                                ? `${room.memberCount} ${room.memberCount === 1 ? 'member' : 'members'}`
                                : 'Private conversation'}
                        </p>
                    </div>
                </div>
                <span
                    className={cn(
                        "inline-flex items-center gap-[7px] rounded-full bg-warn-tint px-2.5 py-1 text-[11.5px] font-semibold text-warn-ink before:size-[7px] before:rounded-full before:bg-current before:content-['']",
                        chat.status === 'connected' &&
                            'bg-green-tint text-green-ink before:animate-[sk-live_2.2s_ease-out_infinite] before:bg-green',
                    )}
                    role="status"
                >
                    {chat.status === 'connected' ? 'Live' : 'Reconnecting…'}
                </span>
            </header>
            {chat.error && (
                <div className="bg-warn-tint px-6 py-2.5 text-[12px] text-warn-ink" role="alert">
                    {chat.error}
                    <button type="button" className="ml-3 cursor-pointer underline" onClick={() => void chat.sync()}>
                        Retry
                    </button>
                </div>
            )}
            <MessageHistory
                base={base}
                messages={chat.messages}
                userId={auth?.id}
                people={room.members}
                hasOlder={chat.hasOlder}
                loadingOlder={chat.loadingOlder}
                onOlder={chat.older}
            />
            <MessageComposer
                base={base}
                people={room.members.filter((member) => member.id !== auth?.id)}
                onSent={(message) => chat.merge([message])}
            />
        </section>
    );
}
