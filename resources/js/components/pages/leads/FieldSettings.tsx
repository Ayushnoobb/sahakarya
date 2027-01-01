import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonDanger,
    buttonPrimary,
    caption,
    errorText,
    eyebrow,
    field as fieldClass,
    iconButton,
    pageHeading,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';
import { router, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { fieldKinds, hasChoices, type LeadField, type LeadFieldKind, type LeadFieldsProps } from './leadTypes';

const kindLabel = Object.fromEntries(fieldKinds.map((kind) => [kind.value, kind.label])) as Record<
    LeadFieldKind,
    string
>;
const tick = 'flex items-start gap-[10px] text-[13.5px] text-ink [&>input]:mt-[3px] [&>input]:size-[16px]';
const chip = 'rounded-full bg-surface-2 px-[9px] py-[2px] text-[12px] font-[550] text-ink-2';

export default function FieldSettings({ team, fields }: LeadFieldsProps) {
    const { guestTeamIds } = usePage<TeamPageProps>().props;
    const readOnly = (guestTeamIds ?? []).includes(team.id);
    const base = `/teams/${team.id}`;
    const [editing, setEditing] = useState<LeadField | 'new' | null>(null);
    const [deleting, setDeleting] = useState<LeadField | null>(null);
    const [busy, setBusy] = useState(false);
    const visit = { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) };

    function move(index: number, step: number) {
        const ids = fields.map((item) => item.id);
        [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
        router.put(`${base}/lead-field-order`, { ids }, visit);
    }

    return (
        <>
            <div className={pageHeading}>
                <div>
                    <p className={eyebrow}>Leads</p>
                    <h1>Fields</h1>
                    <p>
                        Decide what this workspace records about a lead. Every field you add here appears on the lead
                        form and on each lead’s page.
                    </p>
                </div>
                {!readOnly && (
                    <button type="button" className={cn(button, buttonPrimary)} onClick={() => setEditing('new')}>
                        <Plus size={17} />
                        Add field
                    </button>
                )}
            </div>

            {fields.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-line-strong px-6 py-10 text-center">
                    <h2 className="text-[17px] font-[650]">No fields of your own yet</h2>
                    <p className="mx-auto mt-2 max-w-[56ch] text-[14px] text-ink-3">
                        Leads start with a name, company, email, phone, value and source. Add whatever else your work
                        needs: an education consultancy might add passport number, preferred university and intake; a
                        software company might add tech stack, team size and budget.
                    </p>
                </div>
            ) : (
                <ol className="m-0 flex list-none flex-col gap-[10px] p-0">
                    {fields.map((item, index) => (
                        <li
                            key={item.id}
                            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] border border-line bg-surface px-5 py-[14px] shadow-(--shadow-sm)"
                        >
                            <div className="min-w-0 flex-1 basis-[240px]">
                                <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-[650] text-ink [overflow-wrap:anywhere]">
                                    {item.name}
                                    {item.required && (
                                        <span className="rounded-[6px] bg-warn-tint px-[7px] py-[2px] text-[11.5px] font-[550] text-warn-ink">
                                            Required
                                        </span>
                                    )}
                                </p>
                                <p className={cn(caption, 'mt-[2px]')}>
                                    {kindLabel[item.kind]}
                                    {hasChoices(item.kind) &&
                                        (item.creatable ? ' · people can add new options' : ' · fixed list')}
                                </p>
                                {hasChoices(item.kind) && (item.options ?? []).length > 0 && (
                                    <p className="mt-2 flex flex-wrap gap-[6px]">
                                        {(item.options ?? []).slice(0, 12).map((option) => (
                                            <span key={option} className={chip}>
                                                {option}
                                            </span>
                                        ))}
                                        {(item.options ?? []).length > 12 && (
                                            <span className={chip}>+{(item.options ?? []).length - 12} more</span>
                                        )}
                                    </p>
                                )}
                            </div>
                            {!readOnly && (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        className={iconButton}
                                        disabled={busy || index === 0}
                                        aria-label={`Move ${item.name} up`}
                                        onClick={() => move(index, -1)}
                                    >
                                        <ArrowUp size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className={iconButton}
                                        disabled={busy || index === fields.length - 1}
                                        aria-label={`Move ${item.name} down`}
                                        onClick={() => move(index, 1)}
                                    >
                                        <ArrowDown size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className={iconButton}
                                        aria-label={`Edit ${item.name}`}
                                        onClick={() => setEditing(item)}
                                    >
                                        <PencilSimple size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className={cn(iconButton, 'hover:text-danger-ink')}
                                        aria-label={`Delete ${item.name}`}
                                        onClick={() => setDeleting(item)}
                                    >
                                        <Trash size={16} />
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ol>
            )}

            {editing && (
                <FieldForm
                    key={editing === 'new' ? 'new' : editing.id}
                    base={base}
                    field={editing === 'new' ? undefined : editing}
                    onClose={() => setEditing(null)}
                />
            )}
            {deleting && (
                <FormModal
                    id={`delete-lead-field-${deleting.id}`}
                    title="Delete field"
                    description={`Delete “${deleting.name}”? What every lead holds for it is removed too, and cannot be brought back.`}
                    onClose={() => setDeleting(null)}
                >
                    <div className={cn(projectForm, projectFormInModal)}>
                        <div className={cn(projectFormActions, projectFormActionsInModal)}>
                            <button type="button" className={button} onClick={() => setDeleting(null)} disabled={busy}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={cn(button, buttonDanger)}
                                disabled={busy}
                                onClick={() =>
                                    router.delete(`${base}/lead-fields/${deleting.id}`, {
                                        ...visit,
                                        onSuccess: () => setDeleting(null),
                                    })
                                }
                            >
                                {busy ? 'Deleting…' : 'Delete field'}
                            </button>
                        </div>
                    </div>
                </FormModal>
            )}
        </>
    );
}

function FieldForm({ base, field, onClose }: { base: string; field?: LeadField; onClose: () => void }) {
    const [name, setName] = useState(field?.name ?? '');
    const [kind, setKind] = useState<LeadFieldKind>(field?.kind ?? 'text');
    const [options, setOptions] = useState((field?.options ?? []).join('\n'));
    const [creatable, setCreatable] = useState(field?.creatable ?? false);
    const [required, setRequired] = useState(field?.required ?? false);
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const choices = hasChoices(kind);

    function submit(event: FormEvent) {
        event.preventDefault();
        const data = {
            name,
            kind,
            required,
            creatable: choices && creatable,
            options: choices
                ? options
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                : [],
        };
        const visit = {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
            onError: setErrors,
            onSuccess: onClose,
        };
        if (field) router.put(`${base}/lead-fields/${field.id}`, data, visit);
        else router.post(`${base}/lead-fields`, data, visit);
    }

    return (
        <FormModal
            id={field ? `edit-lead-field-${field.id}` : 'create-lead-field'}
            title={field ? 'Edit field' : 'Add field'}
            description={
                field ? `Change how “${field.name}” is asked for.` : 'A new piece of information to keep on every lead.'
            }
            onClose={onClose}
        >
            <form className={cn(projectForm, projectFormInModal)} onSubmit={submit}>
                <label className={fieldClass}>
                    <span>Field name</span>
                    <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        maxLength={80}
                        autoFocus
                        placeholder="e.g. Passport number"
                        aria-invalid={!!errors.name}
                    />
                </label>
                <label className={fieldClass}>
                    <span>Type</span>
                    <select
                        value={kind}
                        disabled={!!field}
                        onChange={(event) => setKind(event.target.value as LeadFieldKind)}
                    >
                        {fieldKinds.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                    <span className={caption}>
                        {field
                            ? 'The type cannot change once leads may hold values for it.'
                            : fieldKinds.find((item) => item.value === kind)?.hint}
                    </span>
                </label>
                {choices && (
                    <>
                        <label className={fieldClass}>
                            <span>Options</span>
                            <textarea
                                value={options}
                                onChange={(event) => setOptions(event.target.value)}
                                rows={5}
                                placeholder={'One option on each line\nFall\nSpring'}
                                aria-invalid={!!errors.options}
                            />
                        </label>
                        <label className={tick}>
                            <input
                                type="checkbox"
                                checked={creatable}
                                onChange={(event) => setCreatable(event.target.checked)}
                            />
                            <span>
                                Creatable
                                <span className={caption}>
                                    People can type an option that is not on the list. It is added to the list for next
                                    time. Leave off to allow only the options above.
                                </span>
                            </span>
                        </label>
                    </>
                )}
                <label className={tick}>
                    <input type="checkbox" checked={required} onChange={(event) => setRequired(event.target.checked)} />
                    <span>
                        Required
                        <span className={caption}>A lead cannot be saved without it.</span>
                    </span>
                </label>
                {Object.entries(errors).map(([key, message]) => (
                    <p className={errorText} role="alert" key={key}>
                        {message}
                    </p>
                ))}
                <div className={cn(projectFormActions, projectFormActionsInModal)}>
                    <button className={cn(button, buttonPrimary)} type="submit" disabled={busy}>
                        {busy ? 'Saving…' : field ? 'Save changes' : 'Add field'}
                    </button>
                    <button className={button} type="button" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                </div>
            </form>
        </FormModal>
    );
}
