import { Form } from '@inertiajs/react';
import { useId, useState, type ReactNode } from 'react';
import FormModal from '@/components/ui/FormModal';

export type Member = { id: number; name: string; job_title: string; role: 'employee' | 'hr_admin'; active: boolean };

type FormProps = {
    action: string;
    method?: 'post' | 'patch' | 'delete';
    label: string;
    children?: ReactNode;
    onSuccess?: () => void;
};

export function HRForm({
    action,
    method = 'post',
    label,
    children,
    onSuccess,
    onCancel,
    className,
    danger = false,
}: FormProps & { onCancel?: () => void; className?: string; danger?: boolean }) {
    const errorBag = useId();
    return (
        <Form
            action={action}
            method={method}
            errorBag={errorBag}
            options={{ preserveScroll: true }}
            resetOnSuccess
            onSuccess={onSuccess}
            className={className}
        >
            {({ errors, processing }) => {
                const submit = (
                    <button disabled={processing} className={`ts-button ${danger ? 'ts-danger' : 'ts-primary'}`}>
                        {processing && onCancel ? 'Saving…' : label}
                    </button>
                );
                return (
                    <>
                        {children}
                        {Object.keys(errors).length > 0 && (
                            <ul className="ts-error" role="alert">
                                {Object.entries(errors).map(([field, message]) => (
                                    <li key={field}>{message}</li>
                                ))}
                            </ul>
                        )}
                        {onCancel ? (
                            <div className="ts-project-form-actions">
                                {submit}
                                <button type="button" className="ts-button" onClick={onCancel} disabled={processing}>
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
}) {
    const [open, setOpen] = useState(false);
    const id = 'hr-dialog-' + useId().replace(/[^a-zA-Z0-9]/g, '');
    return (
        <>
            <button
                type="button"
                className={`ts-button sk-hr-trigger${primary ? ' ts-primary' : ''}${danger ? ' is-danger' : ''}`}
                onClick={() => setOpen(true)}
            >
                {trigger}
            </button>
            {open && (
                <FormModal id={id} title={title} description={description} onClose={() => setOpen(false)}>
                    <HRForm
                        {...form}
                        danger={danger}
                        className={`sk-hr-dialog-form${wide ? ' is-wide' : ''}`}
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

export function SectionHead({ title, hint, children }: { title: string; hint?: ReactNode; children?: ReactNode }) {
    return (
        <div className="sk-hr-head">
            <div>
                <h2>{title}</h2>
                {hint && <p>{hint}</p>}
            </div>
            {children && <div className="sk-hr-head-actions">{children}</div>}
        </div>
    );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="ts-field">
            <span>{label}</span>
            {children}
        </label>
    );
}

export function EmployeeField({ members }: { members: Member[] }) {
    return (
        <Field label="Employee">
            <select name="member_id" required defaultValue="">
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
