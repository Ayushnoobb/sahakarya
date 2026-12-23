import { Link } from '@inertiajs/react';
import { Popover } from '@base-ui/react/popover';
import { Bell, Check, Clock, ArrowsLeftRight, UserPlus, X } from '@phosphor-icons/react';
import { useState } from 'react';
import useNotifications from './useNotifications';

export default function NotificationBell({ userId }: { userId: number }) {
    const [open, setOpen] = useState(false);
    const inbox = useNotifications(userId);
    return (
        <Popover.Root
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (value) void inbox.refresh();
            }}
        >
            <Popover.Trigger
                className="ts-notification-trigger"
                aria-label={`Notifications, ${inbox.unread_count} unread`}
            >
                <Bell size={21} />
                {inbox.unread_count > 0 && <span>{inbox.unread_count > 99 ? '99+' : inbox.unread_count}</span>}
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Positioner side="bottom" align="end" sideOffset={12} className="ts-notification-positioner">
                    <Popover.Popup className="teamspace ts-notification-popup">
                        <header>
                            <Popover.Title>Notifications</Popover.Title>
                            <Popover.Close className="ts-icon-button" aria-label="Close notifications">
                                <X size={18} />
                            </Popover.Close>
                        </header>
                        <div className="ts-notification-toolbar">
                            <span>{inbox.unread_count ? `${inbox.unread_count} unread` : 'All caught up'}</span>
                            {inbox.unread_count > 0 && (
                                <button
                                    type="button"
                                    disabled={inbox.saving || !inbox.items.length}
                                    onClick={() => void inbox.read()}
                                >
                                    <Check size={14} /> Mark all as read
                                </button>
                            )}
                        </div>
                        {inbox.error && (
                            <div className="ts-notification-error" role="alert">
                                {inbox.error} <button onClick={() => void inbox.refresh()}>Retry</button>
                            </div>
                        )}
                        <div className="ts-notification-list">
                            {!inbox.items.length && (
                                <p className="ts-notification-empty">
                                    {inbox.loading
                                        ? 'Loading notifications…'
                                        : 'Task assignments, category changes, and due-date reminders will appear here.'}
                                </p>
                            )}
                            {inbox.items.map((item) => {
                                const Icon =
                                    item.kind === 'due' ? Clock : item.kind === 'moved' ? ArrowsLeftRight : UserPlus;
                                return (
                                    <article key={item.id} className={item.read_at ? '' : 'is-unread'}>
                                        <span className={`ts-notification-icon is-${item.kind}`}>
                                            <Icon size={18} />
                                        </span>
                                        <div>
                                            <Link
                                                href={item.url}
                                                onClick={() => {
                                                    void inbox.read(item);
                                                    setOpen(false);
                                                }}
                                            >
                                                <strong>{item.title}</strong>
                                                <p>{item.body}</p>
                                            </Link>
                                            <time dateTime={item.created_at}>
                                                {new Date(item.created_at).toLocaleString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: 'numeric',
                                                    minute: '2-digit',
                                                })}
                                            </time>
                                        </div>
                                        {!item.read_at && (
                                            <button
                                                className="ts-icon-button"
                                                disabled={inbox.saving}
                                                onClick={() => void inbox.read(item)}
                                                aria-label={`Mark notification for task ${item.task_id} as read`}
                                            >
                                                <Check size={16} />
                                            </button>
                                        )}
                                    </article>
                                );
                            })}
                            {inbox.has_more && (
                                <button
                                    className="ts-notification-more"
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
