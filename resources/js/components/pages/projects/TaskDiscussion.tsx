import axios from 'axios';
import { Dialog } from '@base-ui/react/dialog';
import { usePage } from '@inertiajs/react';
import { ClockCounterClockwise, DownloadSimple, Paperclip, PaperPlaneTilt, Trash, X } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import { timeAgo } from '@/lib/dates';
import type { TeamPageProps } from '@/types/teams';
import type { Task } from './taskTypes';

type Person = { id: number; name: string };
type Comment = { id: number; user_id: number; body: string; created_at: string; user?: Person };
type Activity = { id: number; kind: string; detail: string; created_at: string; user?: Person };
type TaskFile = { id: number; name: string; size: number; created_at: string };
type Entry =
    | { type: 'comment'; at: string; key: string; comment: Comment }
    | { type: 'activity'; at: string; key: string; activity: Activity };

export default function TaskDiscussion({ task, base, onClose }: { task: Task; base: string; onClose: () => void }) {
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
                <Dialog.Backdrop className="ts-modal-backdrop" />
                <Dialog.Popup className="teamspace sk-discussion" initialFocus={input}>
                    <header className="ts-modal-heading">
                        <div>
                            <Dialog.Title>{task.title}</Dialog.Title>
                            <Dialog.Description>Comments, files and history for this task.</Dialog.Description>
                        </div>
                        <Dialog.Close className="ts-icon-button" aria-label="Close discussion">
                            <X size={20} />
                        </Dialog.Close>
                    </header>

                    <section className="sk-discussion-files" aria-label="Files">
                        {files.map((file) => (
                            <span key={file.id} className="sk-file">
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
                        {readOnly && !files.length && <span className="ts-caption">No files attached.</span>}
                        <button
                            type="button"
                            hidden={readOnly}
                            className="sk-file is-add"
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

                    <ol className="sk-timeline" aria-label="Discussion" aria-busy={loading}>
                        {loading && <li className="sk-timeline-note">Loading…</li>}
                        {!loading && !entries.length && (
                            <li className="sk-timeline-note">No comments yet. Start the discussion below.</li>
                        )}
                        {entries.map((entry) =>
                            entry.type === 'comment' ? (
                                <li key={entry.key} className="sk-comment">
                                    <Avatar name={entry.comment.user?.name ?? 'Someone'} size="sm" />
                                    <div>
                                        <header>
                                            <strong>{entry.comment.user?.name ?? 'Someone'}</strong>
                                            <time dateTime={entry.at} suppressHydrationWarning>
                                                {timeAgo(entry.at)}
                                            </time>
                                            {entry.comment.user_id === auth?.id && (
                                                <button
                                                    type="button"
                                                    aria-label="Delete comment"
                                                    onClick={() => removeComment(entry.comment)}
                                                >
                                                    <Trash size={14} />
                                                </button>
                                            )}
                                        </header>
                                        <p>{withMentions(entry.comment.body, people)}</p>
                                    </div>
                                </li>
                            ) : (
                                <li key={entry.key} className="sk-activity">
                                    <ClockCounterClockwise size={14} aria-hidden="true" />
                                    <span>
                                        <b>{entry.activity.user?.name ?? 'Someone'}</b> {entry.activity.detail}
                                    </span>
                                    <time dateTime={entry.at} suppressHydrationWarning>
                                        {timeAgo(entry.at)}
                                    </time>
                                </li>
                            ),
                        )}
                    </ol>

                    <footer className="sk-discussion-composer" hidden={readOnly}>
                        {suggestions.length > 0 && (
                            <ul className="sk-mentions" aria-label="Mention a teammate">
                                {suggestions.map((person) => (
                                    <li key={person.id}>
                                        <button type="button" onClick={() => pick(person.name)}>
                                            <Avatar name={person.name} size="sm" /> {person.name}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <textarea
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
                        <div>
                            <span className="ts-caption">
                                <kbd>⌘</kbd> + <kbd>Enter</kbd> to post
                            </span>
                            <button
                                type="button"
                                className="ts-button ts-primary"
                                disabled={busy || !body.trim()}
                                onClick={() => void send()}
                            >
                                <PaperPlaneTilt size={16} /> Comment
                            </button>
                        </div>
                        {error && (
                            <p className="ts-error" role="alert">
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
    return body.split(pattern).map((part, index) => (index % 2 ? <mark key={index}>{part}</mark> : part));
}

function escape(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
