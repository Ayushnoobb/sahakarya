import axios from 'axios';
import { Paperclip, PaperPlaneTilt, X } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ChatMessage } from './types';

export default function MessageComposer({ base, onSent }: { base: string; onSent: (message: ChatMessage) => void }) {
    const [body, setBody] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const clientId = useRef<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const picker = useRef<HTMLInputElement>(null);
    async function send() {
        if (busy || (!body.trim() && !file)) return;
        setBusy(true);
        setError('');
        clientId.current ??= crypto.randomUUID();
        try {
            const form = new FormData();
            form.append('body', body);
            form.append('client_id', clientId.current);
            if (file) form.append('file', file);
            const { data } = await axios.post<{ message: ChatMessage }>(`${base}/messages`, form);
            onSent(data.message);
            setBody('');
            setFile(null);
            clientId.current = null;
        } catch (error) {
            setError(
                axios.isAxiosError(error) && error.response?.status === 422
                    ? 'Messages can be up to 4,000 characters, and files can be documents or images up to 10 MB.'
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
                rows={1}
                disabled={busy}
                placeholder="Write a message…"
                onChange={(event) => {
                    setBody(event.target.value);
                    clientId.current = null;
                }}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        void send();
                    }
                }}
            />
            {file && (
                <span className="sk-file">
                    <span>
                        <Paperclip size={15} aria-hidden="true" />
                        <b>{file.name}</b>
                    </span>
                    <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFile(null)}>
                        <X size={13} />
                    </button>
                </span>
            )}
            <div>
                <button
                    type="button"
                    className="ts-icon-button"
                    aria-label="Attach a file"
                    disabled={busy}
                    onClick={() => picker.current?.click()}
                >
                    <Paperclip size={18} />
                </button>
                <input
                    ref={picker}
                    type="file"
                    className="sr-only"
                    tabIndex={-1}
                    aria-label="Attach a file"
                    onChange={(event) => {
                        setFile(event.target.files?.[0] ?? null);
                        clientId.current = null;
                        event.target.value = '';
                    }}
                />
                <span className="ts-caption">
                    <kbd>Enter</kbd> to send · <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line
                    {body.length > 3500 && <strong> · {4000 - body.length} characters left</strong>}
                </span>
                <button
                    type="button"
                    className="ts-button ts-primary"
                    disabled={busy || (!body.trim() && !file)}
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
