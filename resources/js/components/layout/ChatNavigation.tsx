import axios from 'axios';
import { Link, usePage } from '@inertiajs/react';
import { useEcho, useConnectionStatus } from '@laravel/echo-react';
import { Hash, ChatCircle, Plus } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import CreateChannelForm from '@/components/pages/chat/CreateChannelForm';
import NewDirectMessage from '@/components/pages/chat/NewDirectMessage';
import { iconButton, navItem, navItemActive, navItemIdle } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';

export default function ChatNavigation({ teamId, userId }: { teamId: number; userId: number }) {
    const {
        props: { chatRooms = [], chatMembers = [] },
        url,
    } = usePage<TeamPageProps>();
    const [modal, setModal] = useState<'channel' | 'direct' | null>(null);
    const [navigationRooms, setNavigationRooms] = useState(chatRooms ?? []);
    useEffect(() => setNavigationRooms(chatRooms ?? []), [chatRooms]);
    const status = useConnectionStatus();
    const reload = useCallback(() => {
        void axios
            .get<{ rooms: NonNullable<TeamPageProps['chatRooms']> }>(`/teams/${teamId}/chats`)
            .then(({ data }) => setNavigationRooms(data.rooms))
            .catch(() => {});
    }, [teamId]);
    useEcho(`chat-users.${userId}`, '.chat.updated', reload);
    useEffect(() => {
        if (status === 'connected') reload();
    }, [status, reload]);
    useEffect(() => {
        window.addEventListener('chat:read', reload);
        return () => window.removeEventListener('chat:read', reload);
    }, [reload]);
    const rooms = (navigationRooms ?? []).filter((room) => room.team_id === teamId);
    const members = (chatMembers ?? []).filter((member) => member.team_id === teamId && member.id !== userId);
    return (
        <nav
            className="block w-auto mt-[18px] pt-0 px-0 pb-3 max-[760px]:grid-cols-[1fr_1fr] max-[760px]:gap-3"
            aria-label="Messaging"
        >
            {(['channel', 'direct'] as const).map((kind) => (
                <section key={kind} className={kind === 'direct' ? 'mt-4' : undefined}>
                    <div className="flex items-center justify-between pt-0 pr-[6px] pb-1 pl-[10px]">
                        <h2 className="text-ink-4 text-[11px] font-semibold tracking-[0.08em] uppercase">
                            {kind === 'channel' ? 'Channels' : 'Direct messages'}
                        </h2>
                        <button
                            type="button"
                            className={cn(iconButton, kind === 'channel' && '[.is-guest_&]:hidden')}
                            aria-label={kind === 'channel' ? 'New channel' : 'New message'}
                            onClick={() => {
                                reload();
                                setModal(kind);
                            }}
                        >
                            <Plus size={15} />
                        </button>
                    </div>
                    <ul className="list-none p-0 max-h-none overflow-visible">
                        {rooms
                            .filter((room) => room.kind === kind)
                            .map((room) => (
                                <li key={room.id}>
                                    <Link
                                        href={`/teams/${teamId}/chats/${room.id}`}
                                        className={cn(
                                            navItem,
                                            'py-[6px] px-[10px] text-[13px] cursor-pointer',
                                            url.split('?')[0] === `/teams/${teamId}/chats/${room.id}`
                                                ? navItemActive
                                                : navItemIdle,
                                            url.split('?')[0] !== `/teams/${teamId}/chats/${room.id}` &&
                                                !!room.unread_count &&
                                                'text-ink font-[650]',
                                        )}
                                        aria-current={
                                            url.split('?')[0] === `/teams/${teamId}/chats/${room.id}`
                                                ? 'page'
                                                : undefined
                                        }
                                    >
                                        {kind === 'channel' ? <Hash size={15} /> : <ChatCircle size={15} />}
                                        <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                                            {room.name}
                                        </span>
                                        {!!room.unread_count && (
                                            <span
                                                className="shrink-0 min-w-[20px] ml-auto py-[2px] px-[6px] overflow-hidden rounded-[999px] bg-brand text-on-brand text-center text-[10.5px] font-bold text-ellipsis whitespace-nowrap"
                                                aria-label={`${room.unread_count} unread messages`}
                                            >
                                                {room.unread_count > 99 ? '99+' : room.unread_count}
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            ))}
                    </ul>
                    {kind === 'direct' && !rooms.some((room) => room.kind === 'direct') && (
                        <button
                            type="button"
                            className={cn(
                                navItem,
                                'py-[7px] px-[10px] text-ink-4 text-[12.5px] text-left hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-ink',
                            )}
                            onClick={() => setModal('direct')}
                        >
                            Message a teammate
                        </button>
                    )}
                </section>
            ))}
            {modal === 'channel' && (
                <CreateChannelForm teamId={teamId} members={members} onClose={() => setModal(null)} />
            )}
            {modal === 'direct' && (
                <NewDirectMessage teamId={teamId} members={members} onClose={() => setModal(null)} />
            )}
        </nav>
    );
}
