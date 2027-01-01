import { NepalDateInput } from '@/components/pages/hr/NepalDateInput';
import TaskTagsInput from '@/components/pages/projects/TaskTagsInput';
import { field as fieldClass } from '@/lib/ui';
import { fieldKey, type LeadField } from './leadTypes';

const inputTypes = { number: 'number', email: 'email', phone: 'tel', link: 'url' } as const;

/** The control for one of the workspace's own lead fields. Submits as `fields[f<id>]`. */
export default function LeadFieldInput({
    field,
    value,
    disabled,
    invalid,
}: {
    field: LeadField;
    value: string;
    disabled?: boolean;
    invalid?: boolean;
}) {
    const name = `fields[${fieldKey(field)}]`;
    const options = field.options ?? [];
    const hint = field.required ? '' : '(optional)';
    const label = (
        <span>
            {field.name} {hint && <span className="font-normal text-ink-3">{hint}</span>}
        </span>
    );

    if (field.kind === 'multi_select')
        return (
            <div className="col-span-full">
                <TaskTagsInput
                    label={field.name}
                    hint={hint}
                    name={name}
                    defaultValue={value}
                    suggestions={options}
                    placeholder={field.creatable ? 'Pick or type a new one…' : 'Pick from the list…'}
                    disabled={disabled}
                    fixed={!field.creatable}
                />
            </div>
        );
    if (field.kind === 'date')
        return (
            <NepalDateInput
                label={hint ? `${field.name} ${hint}` : field.name}
                name={name}
                defaultValue={value}
                disabled={disabled}
                invalid={invalid}
            />
        );
    if (field.kind === 'checkbox')
        return (
            <label className="flex min-h-[42px] items-center gap-[10px] self-end text-[13.5px] font-[550] text-ink">
                <input
                    type="checkbox"
                    name={name}
                    value="true"
                    defaultChecked={value === 'true'}
                    className="size-[17px] accent-(--brand)"
                />
                {field.name}
            </label>
        );
    if (field.kind === 'long_text')
        return (
            <label className={`${fieldClass} col-span-full`}>
                {label}
                <textarea
                    name={name}
                    defaultValue={value}
                    rows={3}
                    maxLength={4000}
                    required={field.required}
                    aria-invalid={invalid}
                />
            </label>
        );
    if (field.kind === 'select' && !field.creatable)
        return (
            <label className={fieldClass}>
                {label}
                <select name={name} defaultValue={value} required={field.required} aria-invalid={invalid}>
                    <option value="">Choose…</option>
                    {options.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
            </label>
        );
    const type = field.kind in inputTypes ? inputTypes[field.kind as keyof typeof inputTypes] : 'text';
    return (
        <label className={fieldClass}>
            {label}
            <input
                name={name}
                type={type}
                step={field.kind === 'number' ? 'any' : undefined}
                defaultValue={value}
                maxLength={field.kind === 'select' ? 80 : field.kind === 'link' ? 2000 : 255}
                required={field.required}
                list={field.kind === 'select' ? `lead-field-${field.id}` : undefined}
                placeholder={
                    field.kind === 'select' ? 'Pick or type a new one…' : field.kind === 'link' ? 'https://' : undefined
                }
                aria-invalid={invalid}
            />
            {field.kind === 'select' && (
                <datalist id={`lead-field-${field.id}`}>
                    {options.map((option) => (
                        <option key={option} value={option} />
                    ))}
                </datalist>
            )}
        </label>
    );
}
