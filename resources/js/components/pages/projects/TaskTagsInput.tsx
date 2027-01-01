import { Check, Plus, X } from '@phosphor-icons/react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export const splitTags = (value?: string | null) =>
    (value ?? '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);

const limit = 40;

/** Pick several values from the suggestions, or type a new one unless `fixed`. Submits as one comma-separated field. */
export default function TaskTagsInput({
    label,
    hint,
    name,
    defaultValue,
    suggestions,
    placeholder,
    disabled,
    fixed,
}: {
    label: string;
    hint?: string;
    name: string;
    defaultValue?: string | null;
    suggestions: string[];
    placeholder: string;
    disabled?: boolean;
    fixed?: boolean;
}) {
    const id = useId();
    const input = useRef<HTMLInputElement>(null);
    const [values, setValues] = useState(() => splitTags(defaultValue));
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);

    const typed = query.replaceAll(',', ' ').trim().slice(0, limit);
    const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
    const matches = suggestions.filter((option) => option.toLowerCase().includes(typed.toLowerCase()));
    const creatable = !fixed && typed !== '' && !suggestions.some((option) => same(option, typed));
    const options = [
        ...matches.map((value) => ({ value, create: false })),
        ...(creatable ? [{ value: typed, create: true }] : []),
    ];
    const current = Math.min(active, Math.max(options.length - 1, 0));

    // What the typed text stands for: a suggestion it names, or itself where new values are welcome.
    const meant = () => suggestions.find((option) => same(option, typed)) ?? (fixed ? undefined : typed);

    function toggle(value?: string) {
        if (value === undefined) {
            setQuery('');
            return;
        }
        setValues((list) =>
            list.some((item) => same(item, value)) ? list.filter((item) => !same(item, value)) : [...list, value],
        );
        setQuery('');
        setActive(0);
        input.current?.focus();
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            if (options.length)
                setActive((current + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length);
        } else if (event.key === 'Enter' || event.key === ',') {
            if (event.key === ',' || (open && options.length > 0)) event.preventDefault();
            if (event.key === ',' && typed) toggle(meant());
            else if (event.key === 'Enter' && open && options[current]) toggle(options[current].value);
        } else if (event.key === 'Backspace' && query === '') {
            setValues((list) => list.slice(0, -1));
        } else if (event.key === 'Escape' && open) {
            event.stopPropagation();
            setOpen(false);
        }
    }

    return (
        <div className="relative flex flex-col gap-2 text-left">
            <label htmlFor={id} className="text-[12.5px] font-semibold text-ink-2">
                {label} {hint && <span className="font-normal text-ink-3">{hint}</span>}
            </label>
            <input type="hidden" name={name} value={values.join(', ')} />
            <div
                className={cn(
                    'flex min-h-[42px] flex-wrap items-center gap-[6px] rounded-[10px] border border-line-strong bg-surface px-2 py-[6px] shadow-(--shadow-sm) transition-[border-color,box-shadow] duration-150 hover:border-ink-4',
                    'focus-within:border-brand focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)] focus-within:hover:border-brand',
                    disabled && 'opacity-60',
                )}
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        event.preventDefault();
                        input.current?.focus();
                    }
                }}
            >
                {values.map((value) => (
                    <span
                        key={value}
                        className="inline-flex max-w-full items-center gap-1 rounded-full bg-tint py-[3px] pr-1 pl-[10px] text-[12.5px] font-[550] text-brand-ink"
                    >
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap">{value}</span>
                        <button
                            type="button"
                            className="grid size-[18px] place-items-center rounded-full border-0 bg-transparent p-0 text-inherit hover:bg-[color-mix(in_srgb,var(--ink)_12%,transparent)]"
                            aria-label={`Remove ${value}`}
                            disabled={disabled}
                            onClick={() => toggle(value)}
                        >
                            <X size={11} weight="bold" />
                        </button>
                    </span>
                ))}
                <input
                    ref={input}
                    id={id}
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={id + '-list'}
                    aria-autocomplete="list"
                    aria-activedescendant={open && options[current] ? `${id}-option-${current}` : undefined}
                    autoComplete="off"
                    className="h-[26px] min-w-[120px] flex-1 border-0 bg-transparent p-0 px-1 text-[14px] text-ink outline-0! placeholder:text-ink-4"
                    value={query}
                    maxLength={limit}
                    placeholder={values.length ? '' : placeholder}
                    disabled={disabled}
                    onChange={(event) => {
                        setQuery(event.currentTarget.value);
                        setActive(0);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => {
                        setOpen(false);
                        if (typed) toggle(meant());
                    }}
                    onKeyDown={onKeyDown}
                />
            </div>
            {open && options.length > 0 && (
                <ul
                    id={id + '-list'}
                    role="listbox"
                    aria-multiselectable="true"
                    aria-label={label}
                    className="absolute top-full right-0 left-0 z-20 m-0 mt-[6px] max-h-[220px] list-none overflow-y-auto rounded-[14px] border border-line bg-surface p-[6px] shadow-(--shadow-lg)"
                    onMouseDown={(event) => event.preventDefault()}
                >
                    {options.map((option, index) => {
                        const chosen = values.some((value) => same(value, option.value));
                        return (
                            <li
                                key={(option.create ? 'new:' : '') + option.value}
                                id={`${id}-option-${index}`}
                                role="option"
                                aria-selected={chosen}
                                className={cn(
                                    'flex cursor-pointer items-center gap-2 rounded-[9px] px-[10px] py-2 text-[13.5px] text-ink',
                                    index === current && 'bg-surface-2',
                                )}
                                onMouseEnter={() => setActive(index)}
                                onClick={() => toggle(option.value)}
                            >
                                {option.create && <Plus size={14} className="shrink-0 text-ink-3" />}
                                <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                                    {option.create ? `Add “${option.value}”` : option.value}
                                </span>
                                {chosen && <Check size={15} className="shrink-0 text-brand-ink" />}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
