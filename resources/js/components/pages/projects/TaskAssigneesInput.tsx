import { Check, X } from '@phosphor-icons/react';
import { useState } from 'react';

type Member = { id: number; name: string };

export default function TaskAssigneesInput({ members, defaultValue, disabled }: { members: Member[]; defaultValue: string[]; disabled?: boolean }) {
    const [selected, setSelected] = useState(defaultValue);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const available = members.filter((member) => member.name.toLowerCase().includes(query.toLowerCase()));
    const toggle = (id: string) => setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
    return <div className="flex flex-col gap-2 text-left">
        <span className="text-[12.5px] font-semibold text-ink-2">Assignees</span>
        <div className="relative">
            {selected.map((id) => <input key={id} type="hidden" name="assignee_ids[]" value={id} />)}
            <div className="flex min-h-[42px] flex-wrap items-center gap-[6px] rounded-[10px] border border-line-strong bg-surface px-2 py-[6px] shadow-(--shadow-sm) transition-[border-color,box-shadow] duration-150 hover:border-ink-4 focus-within:border-brand focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)] focus-within:hover:border-brand" onClick={() => setOpen(true)}>
                {selected.map((id) => { const member = members.find((item) => String(item.id) === id); return <span key={id} className="inline-flex items-center gap-1 rounded-full bg-tint px-2.5 py-1 text-[12.5px] text-brand-ink">{member?.name ?? id}<button type="button" onClick={(event) => { event.stopPropagation(); toggle(id); }}><X size={12} /></button></span>; })}
                <input aria-label="Assignees" className="h-[26px] min-w-[120px] flex-1 border-0 bg-transparent p-0 px-1 text-[14px] text-ink outline-0! placeholder:text-ink-4" placeholder={selected.length ? '' : 'Pick team members'} value={query} disabled={disabled} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} />
            </div>
            {open && <div className="absolute top-full z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-[14px] border border-line bg-surface p-1 shadow-(--shadow-lg)" onMouseLeave={() => setOpen(false)}>{available.map((member) => { const id = String(member.id); const chosen = selected.includes(id); return <button type="button" key={id} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-surface-2" onClick={() => toggle(id)}>{member.name}{chosen && <Check size={15} className="ml-auto text-brand" />}</button>; })}</div>}
        </div>
    </div>;
}
