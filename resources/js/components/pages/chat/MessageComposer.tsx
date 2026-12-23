import axios from 'axios';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ChatMessage } from './types';

export default function MessageComposer({ base, onSent }: { base: string; onSent: (message: ChatMessage) => void }) {
    const [body, setBody] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const clientId = useRef<string | null>(null);
    async function send() {
        if (busy || !body.trim()) return;
        setBusy(true);
        setError('');
        clientId.current ??= crypto.randomUUID();
        try {
            const { data } = await axios.post<{ message: ChatMessage }>(`${base}/messages`, {
                body,
                client_id: clientId.current,
            });
            onSent(data.message);
            setBody('');
            clientId.current = null;
        } catch (error) {
            setError(
                axios.isAxiosError(error) && error.response?.status === 422
                    ? 'Please enter a message of up to 4,000 characters.'
                    : 'Message could not be sent. Your draft is kept—try again.',
            );
        } finally {
            setBusy(false);
        }
    }
    return (
        <div className="ts-message-composer">
            <label className="sr-only" htmlFor="message-body">
                Message
            </label>
            <textarea
                id="message-body"
                value={body}
                maxLength={4000}
                rows={3}
                disabled={busy}
                placeholder="Write a message…"
                onChange={(event) => {
                    setBody(event.target.value);
                    clientId.current = null;
                }}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                        event.preventDefault();
                        void send();
                    }
                }}
            />
            <div>
                <span className="ts-caption">Ctrl / ⌘ + Enter to send</span>
                <button
                    type="button"
                    className="ts-button ts-primary"
                    disabled={busy || !body.trim()}
                    onClick={() => void send()}
                >
                    <PaperPlaneTilt size={16} />
                    {busy ? 'Sending…' : 'Send'}
                </button>
            </div>
            {error && (
                <p className="ts-error" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
