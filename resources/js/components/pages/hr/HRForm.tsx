import { Form } from '@inertiajs/react';
import { useId, useState, type ReactNode } from 'react';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonDanger,
    buttonPrimary,
    errorText,
    hrDialogActions,
    hrDialogError,
    hrDialogField,
    hrDialogForm,
    hrDialogFormWide,
    projectFormActions,
    projectFormActionsInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';

export type Role = 'employee' | 'hr_admin' | 'admin' | 'finance';
export const roleLabels: Record<Role, string> = {
    employee: 'Employee',
    hr_admin: 'HR admin',
    admin: 'Admin',
    finance: 'Finance',
};
export type Member = { id: number; name: string; job_title: string; role: Role; active: boolean };

/** The role picker. Admin acts like the owner, HR admin runs HR, Finance runs pay. */
export function RoleField({ value }: { value?: Role }) {
    return (
        <Field label="HR role">
            <select name="role" defaultValue={value ?? 'employee'}>
                <option value="employee">Employee: own records only</option>
                <option value="hr_admin">HR admin: runs attendance, leave, schedule and pay</option>
                <option value="finance">Finance: runs salaries, payroll, loans and claims</option>
                <option value="admin">Admin: everything, plus people and roles</option>
            </select>
        </Field>
    );
}

type FormProps = {
    action: string;
    method?: 'post' | 'put' | 'patch' | 'delete';
    label: string;
    children?: ReactNode;
    onSuccess?: () => void;
};

// A <button> inherits the page's 1.5 line height; a link styled as a button keeps the button's own 1.4.
export const pill = cn(button, 'leading-[1.5]');
const cardMin = 'min-w-[120px]';
/** Small neutral button: the default for one-click forms and row actions inside a section card. */
export const rowButton = cn(pill, cardMin, 'm-0 min-h-8 px-3 py-[5px]');
export const rowLink = cn(button, cardMin, 'm-0 min-h-8 px-3 py-[5px]');
/** Size of a dialog trigger that sits among row actions. */
export const rowTrigger = 'min-h-8 px-3 py-[5px]';
const quietButton = cn(rowButton, 'border-line shadow-none hover:border-ink-3 hover:bg-surface-2');
export const inlineForm = 'inline-flex flex-col gap-1';

/** Section card of the HR workspace and the employee profile. */
export const card = cn(
    'm-0 block max-w-none rounded-[24px] border border-line bg-surface px-[26px] py-6 shadow-(--shadow-sm)',
    'animate-[sk-rise_0.3s_var(--ease-out)_both] max-[640px]:p-[18px]',
);
export const emptyNote = 'rounded-[16px] border border-dashed border-line p-[18px] text-center text-ink-3';
/** The same note as a direct child of a section card. */
export const cardEmptyNote = cn(emptyNote, 'mt-[7px] text-[14px] leading-[1.55] text-ink-2');

const badgeGood = 'bg-[color-mix(in_srgb,#22c55e_16%,transparent)] text-[color-mix(in_srgb,#15803d_80%,var(--ink))]';
const badgeWarn = 'bg-warn-tint text-warn-ink';
const badgeTones: Record<string, string> = {
    good: badgeGood,
    draft: badgeWarn,
    approved: cn(badgeGood, 'capitalize'),
    pending: cn(badgeWarn, 'capitalize'),
    rejected: 'bg-danger-tint text-danger-ink capitalize',
    withdrawn: 'capitalize',
    cancelled: 'capitalize',
};
export function badge(tone?: string) {
    return cn(
        'inline-flex rounded-full bg-surface-2 px-[10px] py-[3px] text-[12px] font-semibold text-ink-3',
        tone && badgeTones[tone],
    );
}

export const records = 'grid gap-[10px]';
export const record = 'grid gap-3 rounded-[18px] bg-surface-2 px-[18px] py-4';
export const recordHead = 'flex flex-wrap items-center gap-[14px]';
export const recordNote = 'text-[13.5px] leading-[1.5] text-ink-2';
export const who = 'flex min-w-[140px] flex-1 flex-col';
export const whoDetail = 'text-[12.5px] text-ink-3';
export const actions = 'flex flex-wrap gap-[6px]';
export const figure = 'inline-flex items-baseline gap-[6px] text-[19px] font-[650] tracking-[-0.02em]';
export const figureUnit = 'text-[12px] font-[550] tracking-normal text-ink-3';
export const chips = 'flex flex-wrap gap-2';
export const chip =
    'inline-flex items-baseline gap-2 rounded-[12px] bg-surface-2 px-[14px] py-2 font-mono text-[12.5px]';
export const chipName = 'font-sans text-[13.5px] font-[650]';
export const amounts = 'm-0 grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[10px] max-[640px]:grid-cols-[1fr]';
// Four tiles keep two columns on phones, where the three-tile grid stacks.
export const amountsFour =
    'm-0 grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[10px] max-[720px]:grid-cols-[repeat(2,minmax(0,1fr))]';
export const amount = 'rounded-[14px] bg-surface px-[14px] py-3';
export const amountNet = 'rounded-[14px] bg-ink px-[14px] py-3 text-surface [&>dt]:text-inherit [&>dt]:opacity-70';
export const amountLabel = 'text-[12px] font-semibold text-ink-3';
export const amountValue = 'mt-1 mb-0 mx-0 text-[16px] font-[650] tracking-[-0.01em]';
/** Rows inside a dialog fieldset: two fields and a remove button. */
export const fieldRow = 'col-span-full flex flex-wrap items-end gap-[10px] [&>label]:flex-1';
export const fieldsetButton = cn(pill, 'm-0 min-h-9 justify-self-start');

export function HRForm({
    action,
    method = 'post',
    label,
    children,
    onSuccess,
    onCancel,
    className,
    buttonClassName,
    buttonIcon,
    danger = false,
}: FormProps & {
    onCancel?: () => void;
    className?: string;
    buttonClassName?: string;
    buttonIcon?: ReactNode;
    danger?: boolean;
}) {
    const errorBag = useId();
    return (
        <Form
            action={action}
            method={method}
            errorBag={errorBag}
            options={{ preserveScroll: true }}
            resetOnSuccess
            onSuccess={onSuccess}
            className={className ?? cn(inlineForm, 'm-0 p-0 align-middle')}
        >
            {({ errors, processing }) => {
                const submit = (
                    <button
                        disabled={processing}
                        aria-label={buttonIcon ? label : undefined}
                        title={buttonIcon ? label : undefined}
                        className={
                            buttonClassName ??
                            (onCancel ? cn(pill, danger ? buttonDanger : buttonPrimary) : quietButton)
                        }
                    >
                        {buttonIcon ?? (processing && onCancel ? 'Saving…' : label)}
                    </button>
                );
                return (
                    <>
                        {children}
                        {Object.keys(errors).length > 0 && (
                            <ul
                                className={cn(
                                    errorText,
                                    onCancel && hrDialogError,
                                    // Inside a section card the list is laid out as divided rows.
                                    !onCancel &&
                                        !className &&
                                        'm-0 list-none p-0 [&>li]:border-b [&>li]:border-line [&>li]:py-3 [&>li]:text-[14px] [&>li]:leading-[1.5] [&>li:last-child]:border-b-0',
                                )}
                                role="alert"
                            >
                                {Object.entries(errors).map(([field, message]) => (
                                    <li key={field}>{message}</li>
                                ))}
                            </ul>
                        )}
                        {onCancel ? (
                            <div className={cn(projectFormActions, projectFormActionsInModal, hrDialogActions)}>
                                {submit}
                                <button type="button" className={pill} onClick={onCancel} disabled={processing}>
                                    Cancel
                                </button>
                            </div>
                        ) : (
                            submit
                        )}
                    </>
                );
            }}
        </Form>
    );
}

/** A button that opens the form in a dialog and closes it once the change is saved. */
export function FormDialog({
    trigger,
    title,
    description,
    primary = false,
    danger = false,
    wide = false,
    triggerClassName,
    triggerLabel,
    onSuccess,
    children,
    ...form
}: FormProps & {
    trigger: ReactNode;
    title: string;
    description: string;
    primary?: boolean;
    danger?: boolean;
    wide?: boolean;
    /** Size overrides for the trigger. Without it the button keeps a section card's 120px minimum width. */
    triggerClassName?: string;
    triggerLabel?: string;
}) {
    const [open, setOpen] = useState(false);
    const id = 'hr-dialog-' + useId().replace(/[^a-zA-Z0-9]/g, '');
    return (
        <>
            <button
                type="button"
                aria-label={triggerLabel}
                title={triggerLabel}
                className={cn(
                    pill,
                    cardMin,
                    'm-0 min-h-[38px]',
                    primary && buttonPrimary,
                    danger && 'hover:border-danger hover:text-danger-ink',
                    triggerClassName,
                )}
                onClick={() => setOpen(true)}
            >
                {trigger}
            </button>
            {open && (
                <FormModal id={id} title={title} description={description} onClose={() => setOpen(false)}>
                    <HRForm
                        {...form}
                        danger={danger}
                        className={cn(hrDialogForm, wide && hrDialogFormWide)}
                        onCancel={() => setOpen(false)}
                        onSuccess={() => {
                            setOpen(false);
                            onSuccess?.();
                        }}
                    >
                        {children}
                    </HRForm>
                </FormModal>
            )}
        </>
    );
}

export const summaryLink = 'w-fit cursor-pointer py-[5px] text-[13px] font-semibold text-ink-2 hover:text-ink';
/** The last fieldset of a dialog form lays its fields out in two columns. */
export const fieldsetPair = 'grid-cols-[repeat(2,minmax(0,1fr))]!';
export const prefillNote = 'col-span-full m-0 rounded-[10px] bg-surface-2 px-3 py-[9px]';
export const headActions = 'flex flex-wrap items-center gap-2';

export function SectionHead({ title, hint, children }: { title: string; hint?: ReactNode; children?: ReactNode }) {
    return (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
            <div>
                <h2 className="m-0 text-[18px] font-[650] tracking-[-0.2px]">{title}</h2>
                {hint && <p className="mt-1 max-w-[62ch] text-[13.5px] leading-[1.5] text-ink-3">{hint}</p>}
            </div>
            {children && <div className={headActions}>{children}</div>}
        </div>
    );
}

/** A labelled control. It is styled for a dialog form unless `className` says otherwise. */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
    return (
        <label className={className ?? hrDialogField}>
            <span>{label}</span>
            {children}
        </label>
    );
}

export function EmployeeField({
    members,
    only,
    onChange,
}: {
    members: Member[];
    only?: number;
    onChange?: (id: number) => void;
}) {
    if (only) return <input type="hidden" name="member_id" value={only} />;
    return (
        <Field label="Employee">
            <select
                name="member_id"
                required
                defaultValue=""
                onChange={(event) => onChange?.(Number(event.currentTarget.value))}
            >
                <option value="" disabled>
                    Select an employee
                </option>
                {members
                    .filter((member) => member.active)
                    .map((member) => (
                        <option key={member.id} value={member.id}>
                            {member.name}
                        </option>
                    ))}
            </select>
        </Field>
    );
}
