import { useCalendar } from '@/lib/calendar';
import axios from 'axios';
import { Dialog } from '@base-ui/react/dialog';
import { usePage } from '@inertiajs/react';
import { ClockCounterClockwise, DownloadSimple, Paperclip, PaperPlaneTilt, Trash, X } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import { timeAgo } from '@/lib/dates';
import {
    button,
    buttonPrimary,
    caption,
    errorText,
    file as fileChip,
    fileAdd,
    iconButton,
    modalBackdrop,
    modalHeading,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import type { Task } from './taskTypes';

type Person = { id: number; name: string };
type Comment = { id: number; user_id: number; body: string; created_at: string; user?: Person };
type Activity = { id: number; kind: string; detail: string; created_at: string; user?: Person };
type TaskFile = { id: number; name: string; size: number; created_at: string };
const stamp = 'text-[11.5px] text-ink-4';
const note = 'm-auto text-center text-[13.5px] text-ink-3';
const key =
    'inline-grid min-w-5 place-items-center rounded-[5px] border border-b-2 border-line-strong bg-surface px-[5px] py-px font-mono text-[10.5px] leading-[1.5] text-ink-3';

type Entry =
    | { type: 'comment'; at: string; key: string; comment: Comment }
    | { type: 'activity'; at: string; key: string; activity: Activity };

export default function TaskDiscussion({ task, base, onClose }: { task: Task; base: string; onClose: () => void }) {
    const calendar = useCalendar();
    const { auth, chatMembers = [], guestTeamIds = [] } = usePage<TeamPageProps>().props;
    const teamId = Number(base.split('/')[2]);
    const readOnly = (guestTeamIds ?? []).includes(teamId);
    const people = useMemo(
        () => (chatMembers ?? []).filter((member) => member.team_id === teamId),
        [chatMembers, teamId],
    );
    const root = `${base}/tasks/${task.id}`;
    const [comments, setComments] = useState<Comment[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [files, setFiles] = useState<TaskFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [body, setBody] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const input = useRef<HTMLTextAreaElement>(null);
    const picker = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let cancelled = false;
        axios
            .get<{ comments: Comment[]; activities: Activity[]; files: TaskFile[] }>(`${root}/activity`)
            .then(({ data }) => {
                if (cancelled) return;
                setComments(data.comments ?? []);
                setActivities(data.activities ?? []);
                setFiles(data.files ?? []);
            })
            .catch(() => !cancelled && setError('The discussion could not be loaded.'))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [root]);

    const entries: Entry[] = [
        ...comments.map((comment) => ({
            type: 'comment' as const,
            at: comment.created_at,
            key: `c${comment.id}`,
            comment,
        })),
        ...activities.map((activity) => ({
            type: 'activity' as const,
            at: activity.created_at,
            key: `a${activity.id}`,
            activity,
        })),
    ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

    // The word being typed after an "@" decides which teammates to suggest.
    const mention = /(?:^|\s)@([^\s@]*)$/.exec(body);
    const suggestions = mention
        ? people.filter((person) => person.name.toLowerCase().startsWith(mention[1].toLowerCase())).slice(0, 5)
        : [];

    function pick(name: string) {
        setBody((current) => current.replace(/@([^\s@]*)$/, `@${name} `));
        input.current?.focus();
    }

    async function send() {
        if (busy || !body.trim()) return;
        setBusy(true);
        setError('');
        try {
            const { data } = await axios.post<{ comment: Comment }>(`${root}/comments`, { body });
            setComments((current) => [...current, data.comment]);
            setBody('');
        } catch (failure) {
            setError(failed(failure, 'Your comment could not be posted. Try again.'));
        } finally {
            setBusy(false);
        }
    }

    async function removeComment(comment: Comment) {
        try {
            await axios.delete(`${root}/comments/${comment.id}`);
            setComments((current) => current.filter((item) => item.id !== comment.id));
        } catch (failure) {
            setError(failed(failure, 'That comment could not be deleted.'));
        }
    }

    async function upload(file: File | undefined) {
        if (!file) return;
        setBusy(true);
        setError('');
        try {
            const form = new FormData();
            form.append('file', file);
            const { data } = await axios.post<{ file: TaskFile }>(`${root}/files`, form);
            setFiles((current) => [...current, data.file]);
        } catch (failure) {
            setError(failed(failure, 'That file could not be attached. Files can be documents or images up to 10 MB.'));
        } finally {
            setBusy(false);
            if (picker.current) picker.current.value = '';
        }
    }

    async function removeFile(file: TaskFile) {
        try {
            await axios.delete(`${root}/files/${file.id}`);
            setFiles((current) => current.filter((item) => item.id !== file.id));
        } catch (failure) {
            setError(failed(failure, 'That file could not be removed.'));
        }
    }

    return (
        <Dialog.Root
            defaultOpen
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className={modalBackdrop} />
                <Dialog.Popup
                    className="teamspace fixed top-0 right-0 z-[45] flex h-dvh w-[min(520px,100vw)] animate-[sk-drawer_0.26s_var(--ease-out)] flex-col border-l border-line bg-surface shadow-(--shadow-lg) max-[760px]:border-l-0"
                    initialFocus={input}
                >
                    <header
                        className={cn(
                            modalHeading,
                            'border-b border-line px-6 pt-[22px] pb-4 [&_h2]:text-[18px] [&_h2]:leading-[1.25]',
                        )}
                    >
                        <div>
                            <Dialog.Title>{task.title}</Dialog.Title>
                            <Dialog.Description>Comments, files and history for this task.</Dialog.Description>
                        </div>
                        <Dialog.Close className={iconButton} aria-label="Close discussion">
                            <X size={20} />
                        </Dialog.Close>
                    </header>

                    <section className="flex flex-wrap gap-2 border-b border-line px-6 py-[14px]" aria-label="Files">
                        {files.map((file) => (
                            <span key={file.id} className={fileChip}>
                                <a href={`${root}/files/${file.id}`} download>
                                    <DownloadSimple size={15} aria-hidden="true" />
                                    <b>{file.name}</b>
                                    <small>{fileSize(file.size)}</small>
                                </a>
                                {!readOnly && (
                                    <button
                                        type="button"
                                        aria-label={`Remove ${file.name}`}
                                        onClick={() => removeFile(file)}
                                    >
                                        <X size={13} />
                                    </button>
                                )}
                            </span>
                        ))}
                        {readOnly && !files.length && <span className={caption}>No files attached.</span>}
                        <button
                            type="button"
                            hidden={readOnly}
                            className={cn(fileChip, fileAdd)}
                            disabled={busy}
                            onClick={() => picker.current?.click()}
                        >
                            <Paperclip size={15} aria-hidden="true" /> Attach a file
                        </button>
                        <input
                            ref={picker}
                            type="file"
                            className="sr-only"
                            tabIndex={-1}
                            aria-label="Attach a file"
                            onChange={(event) => void upload(event.target.files?.[0])}
                        />
                    </section>

                    <ol
                        className="m-0 flex min-h-0 flex-1 list-none flex-col gap-4 overflow-y-auto px-6 py-5"
                        aria-label="Discussion"
                        aria-busy={loading}
                    >
                        {loading && <li className={note}>Loading…</li>}
                        {!loading && !entries.length && (
                            <li className={note}>No comments yet. Start the discussion below.</li>
                        )}
                        {entries.map((entry) =>
                            entry.type === 'comment' ? (
                                <li key={entry.key} className="flex gap-[11px]">
                                    <Avatar name={entry.comment.user?.name ?? 'Someone'} size="sm" />
                                    <div className="min-w-0 flex-1 rounded-[4px_16px_16px] bg-surface-2 px-[14px] pt-[10px] pb-3">
                                        <header className="flex items-baseline gap-2 text-[13px]">
                                            <strong>{entry.comment.user?.name ?? 'Someone'}</strong>
                                            <time className={stamp} dateTime={entry.at} suppressHydrationWarning>
                                                {timeAgo(entry.at, calendar)}
                                            </time>
                                            {entry.comment.user_id === auth?.id && (
                                                <button
                                                    type="button"
                                                    className="ml-auto text-ink-4 hover:text-danger-ink"
                                                    aria-label="Delete comment"
                                                    onClick={() => removeComment(entry.comment)}
                                                >
                                                    <Trash size={14} />
                                                </button>
                                            )}
                                        </header>
                                        <p className="mt-1 text-[14px] leading-[1.5] [overflow-wrap:anywhere] whitespace-pre-wrap text-ink">
                                            {withMentions(entry.comment.body, people)}
                                        </p>
                                    </div>
                                </li>
                            ) : (
                                <li key={entry.key} className="flex items-baseline gap-2 pl-2 text-[12.5px] text-ink-3">
                                    <ClockCounterClockwise
                                        size={14}
                                        className="shrink-0 self-center"
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <b className="font-semibold text-ink-2">
                                            {entry.activity.user?.name ?? 'Someone'}
                                        </b>{' '}
                                        {entry.activity.detail}
                                    </span>
                                    <time className={stamp} dateTime={entry.at} suppressHydrationWarning>
                                        {timeAgo(entry.at, calendar)}
                                    </time>
                                </li>
                            ),
                        )}
                    </ol>

                    <footer className="relative border-t border-line px-6 pt-[14px] pb-[18px]" hidden={readOnly}>
                        {suggestions.length > 0 && (
                            <ul
                                className="absolute bottom-[calc(100%-8px)] left-6 m-0 w-[250px] list-none rounded-[14px] border border-line bg-surface p-[6px] shadow-(--shadow-lg)"
                                aria-label="Mention a teammate"
                            >
                                {suggestions.map((person, index) => (
                                    <li key={person.id}>
                                        <button
                                            type="button"
                                            className={cn(
                                                'flex w-full items-center gap-[9px] rounded-[9px] px-[9px] py-[7px] text-left text-[13.5px] font-[550] hover:bg-surface-2',
                                                index === 0 && 'bg-surface-2',
                                            )}
                                            onClick={() => pick(person.name)}
                                        >
                                            <Avatar name={person.name} size="sm" /> {person.name}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <textarea
                            className="w-full resize-none rounded-[14px] border border-line bg-surface-2 px-[13px] py-[11px] text-[14px] text-ink placeholder:text-ink-4 focus:border-ink-3 focus:bg-surface"
                            ref={input}
                            rows={2}
                            maxLength={4000}
                            value={body}
                            disabled={busy}
                            aria-label="Write a comment"
                            placeholder="Write a comment… type @ to mention a teammate"
                            onChange={(event) => setBody(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                                    event.preventDefault();
                                    void send();
                                } else if (event.key === 'Tab' && suggestions.length) {
                                    event.preventDefault();
                                    pick(suggestions[0].name);
                                }
                            }}
                        />
                        <div className="mt-[10px] flex items-center justify-between gap-3">
                            <span className={caption}>
                                <kbd className={key}>⌘</kbd> + <kbd className={key}>Enter</kbd> to post
                            </span>
                            <button
                                type="button"
                                className={cn(button, buttonPrimary)}
                                disabled={busy || !body.trim()}
                                onClick={() => void send()}
                            >
                                <PaperPlaneTilt size={16} /> Comment
                            </button>
                        </div>
                        {error && (
                            <p className={errorText} role="alert">
                                {error}
                            </p>
                        )}
                    </footer>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

function failed(failure: unknown, fallback: string) {
    if (axios.isAxiosError(failure) && failure.response?.status === 403) return 'You have view-only access here.';
    return fallback;
}

export function fileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function withMentions(body: string, people: Person[]) {
    const names = people.map((person) => person.name).sort((a, b) => b.length - a.length);
    if (!names.length) return body;
    const pattern = new RegExp(`(@(?:${names.map(escape).join('|')}))`, 'gi');
    return body.split(pattern).map((part, index) =>
        index % 2 ? (
            <mark
                key={index}
                className="rounded-[6px] bg-[color-mix(in_srgb,var(--brand)_18%,transparent)] px-[5px] py-px font-semibold text-brand-ink"
            >
                {part}
            </mark>
        ) : (
            part
        ),
    );
}

function escape(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
