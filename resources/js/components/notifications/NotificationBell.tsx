import { formatCalendarDate, useCalendar } from '@/lib/calendar';
import { Link, usePage } from '@inertiajs/react';
import { Popover } from '@base-ui/react/popover';
import { At, Bell, ChatCircleText, Check, Clock, ArrowsLeftRight, UserPlus, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { iconAction, iconButton } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import useUnreadTitle from './useUnreadTitle';
import useNotifications from './useNotifications';

const kindIcon: Record<string, string> = {
    due: "bg-[#ffe9a8] text-[#15161a] [:root[data-theme='dark']_&]:bg-warn-tint [:root[data-theme='dark']_&]:text-warn-ink",
    mentioned: 'bg-tint text-brand-ink',
    moved: "bg-[#cdeefb] text-[#15161a] [:root[data-theme='dark']_&]:bg-cyan-tint [:root[data-theme='dark']_&]:text-cyan-ink",
};
const defaultIcon =
    "bg-ink text-white [:root[data-theme='dark']_&]:bg-tint-2 [:root[data-theme='dark']_&]:text-brand-ink";

export default function NotificationBell({ userId }: { userId: number }) {
    const calendar = useCalendar();
    const [open, setOpen] = useState(false);
    const inbox = useNotifications(userId);
    const { chatRooms } = usePage<TeamPageProps>().props;
    useUnreadTitle(inbox.unread_count + (chatRooms ?? []).reduce((sum, room) => sum + room.unread_count, 0));
    return (
        <Popover.Root
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (value) void inbox.refresh();
            }}
        >
            <Popover.Trigger
                className={cn(
                    iconAction,
                    'relative cursor-pointer data-[popup-open]:bg-[color-mix(in_srgb,var(--ink)_7%,transparent)] data-[popup-open]:text-ink',
                )}
                aria-label={`Notifications, ${inbox.unread_count} unread`}
            >
                <Bell size={21} />
                {inbox.unread_count > 0 && (
                    <span className="absolute top-px right-px min-w-[18px] py-px px-1 border-2 border-bg rounded-[20px] bg-danger text-white text-[10px] font-bold">
                        {inbox.unread_count > 99 ? '99+' : inbox.unread_count}
                    </span>
                )}
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Positioner side="bottom" align="end" sideOffset={12} className="z-[100]">
                    <Popover.Popup className="teamspace w-[min(410px,calc(100vw-24px))] overflow-hidden border border-line rounded-[14px] bg-surface text-ink shadow-(--shadow-lg) animate-[sk-pop-in_0.16s_var(--ease-out)]">
                        <header className="flex items-center justify-between pt-[18px] px-[18px] pb-3">
                            <Popover.Title className="text-[16px] font-[650]">Notifications</Popover.Title>
                            <Popover.Close
                                className={cn(iconButton, 'disabled:opacity-50')}
                                aria-label="Close notifications"
                            >
                                <X size={18} />
                            </Popover.Close>
                        </header>
                        <div className="flex items-center justify-between pt-0 px-[18px] pb-[14px] border-b border-line text-ink-3 text-[12px]">
                            <span>{inbox.unread_count ? `${inbox.unread_count} unread` : 'All caught up'}</span>
                            {inbox.unread_count > 0 && (
                                <button
                                    type="button"
                                    className="flex items-center gap-1 text-brand-ink font-semibold disabled:opacity-50"
                                    disabled={inbox.saving || !inbox.items.length}
                                    onClick={() => void inbox.read()}
                                >
                                    <Check size={14} /> Mark all as read
                                </button>
                            )}
                        </div>
                        {inbox.error && (
                            <div className="py-[10px] px-4 text-danger-ink text-[12px]" role="alert">
                                {inbox.error}{' '}
                                <button className="underline disabled:opacity-50" onClick={() => void inbox.refresh()}>
                                    Retry
                                </button>
                            </div>
                        )}
                        <div className="max-h-[min(520px,65vh)] overflow-y-auto">
                            {!inbox.items.length && (
                                <p className="mt-1 py-[26px] px-5 text-ink-2 text-center text-[12px] leading-[1.6] [overflow-wrap:anywhere]">
                                    {inbox.loading
                                        ? 'Loading notifications…'
                                        : 'Task assignments, category changes, and due-date reminders will appear here.'}
                                </p>
                            )}
                            {inbox.items.map((item) => {
                                const Icon =
                                    { due: Clock, moved: ArrowsLeftRight, mentioned: At, commented: ChatCircleText }[
                                        item.kind as string
                                    ] ?? UserPlus;
                                return (
                                    <article
                                        key={item.id}
                                        className={cn(
                                            'flex gap-[10px] p-4 border-b border-line',
                                            !item.read_at &&
                                                "bg-surface-2 shadow-[inset_3px_0_0_var(--ink)] [:root[data-theme='dark']_&]:bg-tint [:root[data-theme='dark']_&]:shadow-none",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'grid place-items-center shrink-0 w-8 h-8 rounded-[10px]',
                                                kindIcon[item.kind] ?? defaultIcon,
                                            )}
                                        >
                                            <Icon size={18} />
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <Link
                                                className="group"
                                                href={item.url}
                                                onClick={() => {
                                                    void inbox.read(item);
                                                    setOpen(false);
                                                }}
                                            >
                                                <strong className="text-[13px] font-semibold group-hover:text-brand-ink">
                                                    {item.title}
                                                </strong>
                                                <p className="mt-1 text-ink-2 text-[12px] leading-[1.6] [overflow-wrap:anywhere]">
                                                    {item.body}
                                                </p>
                                            </Link>
                                            <time
                                                className="block mt-2 text-ink-3 text-[11px]"
                                                dateTime={item.created_at}
                                            >
                                                {formatCalendarDate(item.created_at, calendar, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                }) +
                                                    ' · ' +
                                                    new Date(item.created_at).toLocaleTimeString(undefined, {
                                                        hour: 'numeric',
                                                        minute: '2-digit',
                                                    })}
                                            </time>
                                        </div>
                                        {!item.read_at && (
                                            <button
                                                className={cn(iconButton, 'disabled:opacity-50')}
                                                disabled={inbox.saving}
                                                onClick={() => void inbox.read(item)}
                                                aria-label={`Mark “${item.title}” as read`}
                                            >
                                                <Check size={16} />
                                            </button>
                                        )}
                                    </article>
                                );
                            })}
                            {inbox.has_more && (
                                <button
                                    className="w-full p-[14px] text-brand-ink disabled:opacity-50"
                                    disabled={inbox.loading}
                                    onClick={() => void inbox.more()}
                                >
                                    {inbox.loading ? 'Loading…' : 'Load older notifications'}
                                </button>
                            )}
                        </div>
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}
