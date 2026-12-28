import { useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import Avatar from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';

export type MentionPerson = { id: number; name: string };

// The word being typed after an "@" decides which people to suggest.
export function useMentions(
    body: string,
    setBody: (update: (current: string) => string) => void,
    people: MentionPerson[],
    input: RefObject<HTMLTextAreaElement | null>,
) {
    const [active, setActive] = useState(0);
    const [dismissed, setDismissed] = useState('');
    const typed = /(?:^|\s)@([^\s@]*)$/.exec(body);
    const suggestions =
        typed && dismissed !== body
            ? people.filter((person) => person.name.toLowerCase().startsWith(typed[1].toLowerCase())).slice(0, 6)
            : [];
    const current = Math.min(active, Math.max(suggestions.length - 1, 0));

    function pick(name: string) {
        setBody((value) => value.replace(/@([^\s@]*)$/, `@${name} `));
        setActive(0);
        input.current?.focus();
    }

    // Returns true when the key was used by the suggestion list.
    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (!suggestions.length || event.nativeEvent.isComposing) return false;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setActive((current + step + suggestions.length) % suggestions.length);
            return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
            event.preventDefault();
            pick(suggestions[current].name);
            return true;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setDismissed(body);
            return true;
        }
        return false;
    }

    return { suggestions, current, pick, onKeyDown, setActive };
}

export function MentionSuggestions({
    mentions,
    className,
}: {
    mentions: ReturnType<typeof useMentions>;
    className?: string;
}) {
    if (!mentions.suggestions.length) return null;
    return (
        <ul
            className={cn(
                'absolute z-10 m-0 w-[250px] list-none rounded-[14px] border border-line bg-surface p-[6px] shadow-(--shadow-lg)',
                className,
            )}
            role="listbox"
            aria-label="Mention someone"
        >
            {mentions.suggestions.map((person, index) => (
                <li key={person.id} role="option" aria-selected={index === mentions.current}>
                    <button
                        type="button"
                        className={cn(
                            'flex w-full items-center gap-[9px] rounded-[9px] px-[9px] py-[7px] text-left text-[13.5px] font-[550] text-ink',
                            index === mentions.current && 'bg-surface-2',
                        )}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => mentions.setActive(index)}
                        onClick={() => mentions.pick(person.name)}
                    >
                        <Avatar name={person.name} size="sm" /> {person.name}
                    </button>
                </li>
            ))}
        </ul>
    );
}

export function withMentions(body: string, people: MentionPerson[]): ReactNode {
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

// A textarea cannot style part of its text, so a transparent copy laid over it paints the highlights.
export function MentionTextarea({
    people,
    className,
    ref,
    ...props
}: ComponentProps<'textarea'> & { people: MentionPerson[]; value: string }) {
    const overlay = useRef<HTMLDivElement>(null);
    return (
        <div className="relative">
            <textarea
                {...props}
                ref={ref}
                className={className}
                onScroll={(event) => {
                    if (overlay.current) overlay.current.scrollTop = event.currentTarget.scrollTop;
                    props.onScroll?.(event);
                }}
            />
            <div
                ref={overlay}
                aria-hidden="true"
                className={cn(
                    className,
                    'pointer-events-none absolute inset-0 max-h-none min-h-0 overflow-hidden border-transparent bg-transparent text-transparent [overflow-wrap:anywhere] whitespace-pre-wrap [&_mark]:px-0 [&_mark]:py-[2px] [&_mark]:font-[inherit] [&_mark]:text-transparent',
                )}
            >
                {withMentions(props.value, people)}
                {'\u200b'}
            </div>
        </div>
    );
}
