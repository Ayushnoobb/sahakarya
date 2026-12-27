import axios from 'axios';
import { Dialog } from '@base-ui/react/dialog';
import { router, usePage } from '@inertiajs/react';
import {
    ArrowsLeftRight,
    CalendarBlank,
    ChatCircle,
    ChatText,
    CheckSquare,
    ListChecks,
    FolderSimple,
    Hash,
    House,
    MagnifyingGlass,
    Moon,
    Plus,
    SignOut,
    SquaresFour,
    Sun,
    UserCircle,
    Users,
    type Icon,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '@/lib/theme';
import { modalBackdrop } from '@/lib/ui';
import type { TeamPageProps } from '@/types/teams';

type Command = { id: string; group: string; label: string; hint?: string; icon: Icon; run: () => void };

export default function CommandPalette({
    teamId,
    onClose,
    onCreateProject,
}: {
    teamId?: number;
    onClose: () => void;
    onCreateProject: () => void;
}) {
    const { teams = [], navigationProjects = [], chatRooms = [] } = usePage<TeamPageProps>().props;
    const { dark, setTheme } = useTheme();
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const list = useRef<HTMLDivElement>(null);
    const [found, setFound] = useState<Command[]>([]);

    // Task and message text is searched on the server once the query is long enough.
    useEffect(() => {
        const term = query.trim();
        if (!teamId || term.length < 2) {
            setFound([]);
            return;
        }
        const base = `/teams/${teamId}`;
        const controller = new AbortController();
        const timer = setTimeout(() => {
            axios
                .get<{
                    tasks: { id: number; project_id: number; project: string; title: string }[];
                    messages: { id: number; room_id: number; body: string; author: string }[];
                }>(`${base}/search`, { params: { q: term }, signal: controller.signal })
                .then(({ data }) =>
                    setFound([
                        ...(data.tasks ?? []).map((task) => ({
                            id: `task-${task.id}`,
                            group: 'Tasks',
                            label: task.title,
                            hint: task.project,
                            icon: CheckSquare,
                            run: () => router.visit(`${base}/projects/${task.project_id}?task=${task.id}`),
                        })),
                        ...(data.messages ?? []).map((message) => ({
                            id: `message-${message.id}`,
                            group: 'Messages',
                            label: message.body.length > 90 ? `${message.body.slice(0, 90)}…` : message.body,
                            hint: message.author,
                            icon: ChatText,
                            run: () => router.visit(`${base}/chats/${message.room_id}`),
                        })),
                    ]),
                )
                .catch(() => undefined);
        }, 220);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, teamId]);

    const commands = useMemo(() => {
        const visit = (href: string) => () => router.visit(href);
        const items: Command[] = [];
        if (teamId) {
            const base = `/teams/${teamId}`;
            items.push(
                { id: 'overview', group: 'Go to', label: 'Overview', icon: House, run: visit(`${base}/overview`) },
                { id: 'my-tasks', group: 'Go to', label: 'My tasks', icon: ListChecks, run: visit('/my-tasks') },
                {
                    id: 'calendar',
                    group: 'Go to',
                    label: 'Calendar',
                    icon: CalendarBlank,
                    run: visit(`${base}/calendar`),
                },
                { id: 'people', group: 'Go to', label: 'People', icon: Users, run: visit('/dashboard') },
                {
                    id: 'projects',
                    group: 'Go to',
                    label: 'All projects',
                    icon: SquaresFour,
                    run: visit(`${base}/projects`),
                },
            );
            (navigationProjects ?? [])
                .filter((project) => project.team_id === teamId)
                .forEach((project) =>
                    items.push({
                        id: `project-${project.id}`,
                        group: 'Projects',
                        label: project.name,
                        icon: FolderSimple,
                        run: visit(`${base}/projects/${project.id}`),
                    }),
                );
            (chatRooms ?? [])
                .filter((room) => room.team_id === teamId)
                .forEach((room) =>
                    items.push({
                        id: `room-${room.id}`,
                        group: 'Conversations',
                        label: room.name,
                        hint: room.unread_count ? `${room.unread_count} unread` : undefined,
                        icon: room.kind === 'channel' ? Hash : ChatCircle,
                        run: visit(`${base}/chats/${room.id}`),
                    }),
                );
            items.push({
                id: 'new-project',
                group: 'Actions',
                label: 'Create a project',
                icon: Plus,
                run: onCreateProject,
            });
        }
        items.push(
            {
                id: 'theme',
                group: 'Actions',
                label: dark ? 'Switch to light theme' : 'Switch to dark theme',
                icon: dark ? Sun : Moon,
                run: () => setTheme(dark ? 'light' : 'dark'),
            },
            { id: 'profile', group: 'Actions', label: 'Your profile', icon: UserCircle, run: visit('/profile') },
            { id: 'new-team', group: 'Actions', label: 'Create or join a team', icon: Plus, run: visit('/teams/new') },
        );
        teams
            .filter((team) => team.id !== teamId)
            .forEach((team) =>
                items.push({
                    id: `team-${team.id}`,
                    group: 'Switch workspace',
                    label: team.name,
                    icon: ArrowsLeftRight,
                    run: () => router.put('/current-team', { team_id: team.id }),
                }),
            );
        items.push({
            id: 'logout',
            group: 'Actions',
            label: 'Log out',
            icon: SignOut,
            run: () => router.post('/logout'),
        });
        return items;
    }, [teamId, teams, navigationProjects, chatRooms, dark, setTheme, onCreateProject]);

    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const results = [
        ...commands.filter((command) =>
            words.every((word) => `${command.label} ${command.group}`.toLowerCase().includes(word)),
        ),
        ...found,
    ];
    const groups = [...new Set(results.map((command) => command.group))];
    const current = results[Math.min(active, results.length - 1)];

    function choose(command?: Command) {
        if (!command) return;
        onClose();
        command.run();
    }

    function move(offset: number) {
        if (!results.length) return;
        const next = (Math.min(active, results.length - 1) + offset + results.length) % results.length;
        setActive(next);
        list.current?.querySelector(`[data-command="${results[next].id}"]`)?.scrollIntoView({ block: 'nearest' });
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
                    className="teamspace fixed top-[13vh] left-1/2 z-[60] flex flex-col w-[min(620px,calc(100vw-24px))] max-h-[min(520px,74vh)] overflow-hidden border border-line rounded-[18px] bg-surface shadow-(--shadow-lg) [transform:translateX(-50%)] animate-[sk-palette_0.2s_var(--ease-out)]"
                    aria-label="Command palette"
                >
                    <Dialog.Title className="sr-only">Search and commands</Dialog.Title>
                    <label className="flex items-center gap-3 py-0 px-4 border-b border-line text-ink-3">
                        <MagnifyingGlass size={19} aria-hidden="true" />
                        <input
                            className="flex-1 min-w-0 h-[54px] border-0 bg-transparent text-ink text-[16px] placeholder:text-ink-4 focus-visible:outline-0"
                            autoFocus
                            role="combobox"
                            aria-expanded="true"
                            aria-controls="command-results"
                            aria-activedescendant={current ? `command-${current.id}` : undefined}
                            aria-label="Search tasks, messages, projects and actions"
                            placeholder="Search tasks, messages, projects, actions…"
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setActive(0);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                                    event.preventDefault();
                                    move(event.key === 'ArrowDown' ? 1 : -1);
                                } else if (event.key === 'Enter') {
                                    event.preventDefault();
                                    choose(current);
                                }
                            }}
                        />
                        <kbd>esc</kbd>
                    </label>
                    <div
                        className="flex-1 min-h-0 pt-[6px] px-2 pb-2 overflow-y-auto"
                        id="command-results"
                        role="listbox"
                        ref={list}
                    >
                        {groups.map((group) => (
                            <div key={group} role="group" aria-label={group}>
                                <p className="pt-[10px] px-[10px] pb-1 text-ink-4 text-[11px] font-semibold tracking-[0.08em] uppercase">
                                    {group}
                                </p>
                                {results
                                    .filter((command) => command.group === group)
                                    .map((command) => (
                                        <button
                                            type="button"
                                            role="option"
                                            key={command.id}
                                            id={`command-${command.id}`}
                                            data-command={command.id}
                                            aria-selected={command === current}
                                            tabIndex={-1}
                                            className="flex items-center gap-[11px] w-full py-[9px] px-[10px] rounded-[10px] text-ink-2 text-left aria-selected:bg-tint aria-selected:text-ink [&>svg]:shrink-0 [&>svg]:text-ink-3 aria-selected:[&>svg]:text-brand"
                                            onPointerMove={() => setActive(results.indexOf(command))}
                                            onClick={() => choose(command)}
                                        >
                                            <command.icon size={17} aria-hidden="true" />
                                            <span className="flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
                                                {command.label}
                                            </span>
                                            {command.hint && (
                                                <small className="text-brand-ink text-[11.5px] font-semibold">
                                                    {command.hint}
                                                </small>
                                            )}
                                        </button>
                                    ))}
                            </div>
                        ))}
                        {!results.length && (
                            <p className="py-[34px] px-4 text-ink-3 text-center">Nothing matches “{query}”.</p>
                        )}
                    </div>
                    <footer className="flex gap-[18px] py-[9px] px-4 border-t border-line bg-surface-2 text-ink-3 text-[11.5px]">
                        <span className="inline-flex items-center gap-[5px]">
                            <kbd>↑</kbd>
                            <kbd>↓</kbd> to move
                        </span>
                        <span className="inline-flex items-center gap-[5px]">
                            <kbd>↵</kbd> to open
                        </span>
                    </footer>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
