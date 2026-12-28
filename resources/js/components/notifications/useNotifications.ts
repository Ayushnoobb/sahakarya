import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useConnectionStatus, useEcho } from '@laravel/echo-react';

export type TaskNotification = {
    id: number;
    task_id: number | null;
    team_id: number;
    kind: 'assigned' | 'moved' | 'due' | 'mentioned' | 'commented';
    title: string;
    body: string;
    url: string;
    read_at: string | null;
    created_at: string;
};
type Inbox = { items: TaskNotification[]; unread_count: number; has_more: boolean };

export default function useNotifications(userId: number) {
    const [inbox, setInbox] = useState<Inbox>({ items: [], unread_count: 0, has_more: false });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const request = useRef(0);
    const status = useConnectionStatus();
    const refresh = useCallback(async () => {
        const version = ++request.current;
        try {
            const { data } = await axios.get<Inbox>('/notifications');
            if (version === request.current) {
                setInbox(data);
                setError('');
            }
        } catch {
            if (version === request.current) setError('Notifications could not be loaded.');
        } finally {
            if (version === request.current) setLoading(false);
        }
    }, []);
    useEcho(`chat-users.${userId}`, '.notifications.updated', () => void refresh(), [refresh]);
    useEffect(() => {
        void refresh();
        const onFocus = () => void refresh();
        window.addEventListener('focus', onFocus);
        return () => {
            request.current++;
            window.removeEventListener('focus', onFocus);
        };
    }, [refresh]);
    useEffect(() => {
        if (status === 'connected') void refresh();
    }, [status, refresh]);
    async function more() {
        if (loading || !inbox.has_more) return;
        const version = ++request.current;
        setLoading(true);
        try {
            const { data } = await axios.get<Inbox>('/notifications', { params: { before: inbox.items.at(-1)?.id } });
            if (version === request.current)
                setInbox((current) => ({
                    ...data,
                    items: [...new Map([...current.items, ...data.items].map((item) => [item.id, item])).values()],
                }));
        } catch {
            setError('Older notifications could not be loaded.');
        } finally {
            setLoading(false);
        }
    }
    async function read(item?: TaskNotification) {
        if (saving || (item && item.read_at)) return;
        setSaving(true);
        try {
            if (item) await axios.put(`/notifications/${item.id}`);
            else await axios.post('/notification-reads', { through_id: inbox.items[0]?.id });
            await refresh();
        } catch {
            setError('Could not mark notifications as read. Try again.');
        } finally {
            setSaving(false);
        }
    }
    return { ...inbox, loading, saving, error, refresh, more, read };
}
