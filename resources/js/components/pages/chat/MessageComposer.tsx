import axios from 'axios';
import { Paperclip, PaperPlaneTilt, X } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { button, buttonPrimary, caption, errorText, file as fileChip, iconButton } from '@/lib/ui';
import { MentionSuggestions, MentionTextarea, useMentions } from '@/components/ui/Mentions';
import { cn } from '@/lib/utils';
import type { ChatMember, ChatMessage } from './types';

const key =
    'inline-grid min-w-5 place-items-center rounded-[5px] border border-b-2 border-line-strong bg-surface px-[5px] py-px font-mono text-[10.5px] leading-[1.5] text-ink-3';

export default function MessageComposer({
    base,
    people,
    onSent,
}: {
    base: string;
    people: ChatMember[];
    onSent: (message: ChatMessage) => void;
}) {
    const [body, setBody] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const clientId = useRef<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const picker = useRef<HTMLInputElement>(null);
    const input = useRef<HTMLTextAreaElement>(null);
    const mentions = useMentions(body, setBody, people, input);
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
        <div className="relative mx-4 mt-0 mb-4 rounded-[16px] border border-line-strong bg-surface py-1.5 pr-1.5 pl-3.5 shadow-(--shadow-sm) [transition:border-color_0.15s,box-shadow_0.15s] focus-within:border-brand focus-within:[box-shadow:0_0_0_4px_color-mix(in_srgb,var(--brand)_18%,transparent)]">
            <label className="sr-only" htmlFor="message-body">
                Message
            </label>
            <MentionSuggestions mentions={mentions} className="bottom-[calc(100%+6px)] left-2" />
            <MentionTextarea
                people={people}
                id="message-body"
                ref={input}
                className="block max-h-[200px] min-h-[44px] w-full resize-none rounded-[7px] border-0 bg-transparent px-0 pt-2.5 pb-1 text-[14.5px] leading-[1.5] text-ink [field-sizing:content] placeholder:text-ink-4 focus-visible:outline-0"
                value={body}
                maxLength={4000}
                rows={1}
                disabled={busy}
                placeholder="Write a message… type @ to mention someone"
                onChange={(event) => {
                    setBody(event.target.value);
                    clientId.current = null;
                }}
                onKeyDown={(event) => {
                    if (mentions.onKeyDown(event)) return;
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        void send();
                    }
                }}
            />
            {file && (
                <span className={cn(fileChip, 'mb-2')}>
                    <span>
                        <Paperclip size={15} aria-hidden="true" />
                        <b>{file.name}</b>
                    </span>
                    <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFile(null)}>
                        <X size={13} />
                    </button>
                </span>
            )}
            <div className="mt-0.5 flex items-center justify-between gap-2.5 max-[860px]:justify-end">
                <button
                    type="button"
                    className={iconButton}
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
                <span className={cn(caption, 'mr-auto text-[11.5px] max-[860px]:hidden')}>
                    <kbd className={key}>Enter</kbd> to send · <kbd className={key}>Shift</kbd> +{' '}
                    <kbd className={key}>Enter</kbd> for a new line
                    {body.length > 3500 && <strong> · {4000 - body.length} characters left</strong>}
                </span>
                <button
                    type="button"
                    className={cn(button, buttonPrimary)}
                    disabled={busy || (!body.trim() && !file)}
                    onClick={() => void send()}
                >
                    <PaperPlaneTilt size={16} />
                    {busy ? 'Sending…' : 'Send'}
                </button>
            </div>
            {error && (
                <p className={cn(errorText, 'mt-1 mb-1.5')} role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
