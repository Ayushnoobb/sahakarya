import axios from 'axios';
import { useEcho, useConnectionStatus } from '@laravel/echo-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from './types';

export default function useConversation(
    base: string,
    roomId: number,
    initial: ChatMessage[],
    initialHasOlder: boolean,
) {
    const [messages, setMessages] = useState(initial ?? []);
    const [hasOlder, setHasOlder] = useState(initialHasOlder);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [error, setError] = useState('');
    const status = useConnectionStatus();
    const latest = useRef(initial?.at(-1)?.id ?? 0);
    const alive = useRef(true);
    const syncing = useRef(false);
    const merge = useCallback((incoming: ChatMessage[]) => {
        if (!alive.current) return;
        for (const item of incoming) latest.current = Math.max(latest.current, item.id);
        setMessages((current) =>
            Array.from(new Map([...current, ...incoming].map((message) => [message.id, message])).values()).sort(
                (a, b) => a.id - b.id,
            ),
        );
    }, []);
    const sync = useCallback(async () => {
        if (syncing.current) return;
        syncing.current = true;
        try {
            let more = true;
            while (more && alive.current) {
                const { data } = await axios.get<{ messages: ChatMessage[]; hasMore: boolean }>(`${base}/messages`, {
                    params: { after: latest.current },
                });
                merge(data.messages ?? []);
                more = data.hasMore && !!data.messages?.length && latest.current > 0;
                // An empty conversation initially fetches the latest page; older history has its own control.
                if (!data.messages?.length) break;
            }
            if (alive.current) setError('');
        } catch {
            if (alive.current) setError('Messages could not be refreshed. Try again.');
        } finally {
            syncing.current = false;
        }
    }, [base, merge]);
    const { channel } = useEcho<{ message: ChatMessage }>(
        `chat-rooms.${roomId}`,
        '.message.created',
        (event) => merge([event.message]),
        [merge],
    );
    useEffect(() => {
        alive.current = true;
        const current = channel();
        current?.subscribed(sync);
        current?.error(() => setError('Could not subscribe to this conversation. Refresh and try again.'));
        void sync();
        return () => {
            alive.current = false;
            current?.stopListening('.pusher:subscription_succeeded', sync);
        };
    }, [channel, sync]);
    useEffect(() => {
        if (status === 'connected') void sync();
    }, [status, sync]);
    async function older() {
        if (loadingOlder || !hasOlder || !messages.length) return;
        setLoadingOlder(true);
        try {
            const { data } = await axios.get<{ messages: ChatMessage[]; hasMore: boolean }>(`${base}/messages`, {
                params: { before: messages[0].id },
            });
            if (alive.current) {
                merge(data.messages ?? []);
                setHasOlder(data.hasMore);
                setError('');
            }
        } catch {
            if (alive.current) setError('Older messages could not be loaded. Try again.');
        } finally {
            if (alive.current) setLoadingOlder(false);
        }
    }
    return { messages, merge, hasOlder, loadingOlder, older, error, status, sync };
}
