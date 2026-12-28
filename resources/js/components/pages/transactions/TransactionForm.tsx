import { NepalDateInput } from '@/components/pages/hr/NepalDateInput';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonPrimary,
    errorText,
    field,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { Form } from '@inertiajs/react';
import { useState } from 'react';
import { kindLabel, statusLabel, type Kind, type Transaction } from './types';

const pair =
    'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-[14px] max-[480px]:grid-cols-[minmax(0,1fr)]';
const optional = <span className="font-normal text-ink-3">(optional)</span>;
const kindOption =
    'flex-1 cursor-pointer rounded-[9px] px-3 py-2 text-center text-[13.5px] font-[600] text-ink-3 has-checked:bg-surface has-checked:text-ink has-checked:shadow-(--shadow-sm)';

export default function TransactionForm({
    base,
    entry,
    initialKind,
    initialDate,
    categories,
    parties,
    onClose,
}: {
    base: string;
    entry?: Transaction;
    initialKind: Kind;
    initialDate: string;
    categories: string[];
    parties: string[];
    onClose: () => void;
}) {
    const [kind, setKind] = useState<Kind>(entry?.kind ?? initialKind);
    return (
        <FormModal
            id={entry ? `edit-entry-${entry.id}` : 'create-entry'}
            wide
            title={entry ? 'Edit entry' : 'New entry'}
            description="Record money you are owed or have received, and money you have spent or still have to pay."
            onClose={onClose}
        >
            <Form
                action={entry ? `${base}/${entry.id}` : base}
                method={entry ? 'put' : 'post'}
                onSuccess={onClose}
                options={{ preserveScroll: true }}
                className={cn(projectForm, projectFormInModal)}
            >
                {({ processing, errors }) => (
                    <>
                        <div
                            className="flex gap-[3px] rounded-[12px] bg-surface-3 p-[3px]"
                            role="radiogroup"
                            aria-label="Type"
                        >
                            {(['receivable', 'spent'] as const).map((value) => (
                                <label key={value} className={kindOption}>
                                    <input
                                        type="radio"
                                        name="kind"
                                        value={value}
                                        className="sr-only"
                                        checked={kind === value}
                                        onChange={() => setKind(value)}
                                    />
                                    {kindLabel[value]}
                                    <span className="block text-[11.5px] font-normal text-ink-3">
                                        {value === 'receivable' ? 'Money coming in' : 'Money going out'}
                                    </span>
                                </label>
                            ))}
                        </div>
                        <div className={pair}>
                            <label className={field}>
                                <span>What is it for?</span>
                                <input
                                    name="title"
                                    defaultValue={entry?.title}
                                    required
                                    maxLength={160}
                                    placeholder={kind === 'receivable' ? 'e.g. Website invoice' : 'e.g. Office rent'}
                                    aria-invalid={!!errors.title}
                                />
                            </label>
                            <label className={field}>
                                <span>Amount</span>
                                <input
                                    name="amount"
                                    type="number"
                                    min={1}
                                    step={1}
                                    inputMode="numeric"
                                    required
                                    defaultValue={entry?.amount}
                                    placeholder="0"
                                    aria-invalid={!!errors.amount}
                                />
                            </label>
                        </div>
                        <div className={pair}>
                            <label className={field}>
                                <span>
                                    {kind === 'receivable' ? 'From' : 'Paid to'} {optional}
                                </span>
                                <input name="party" list="entry-parties" defaultValue={entry?.party} maxLength={120} />
                                <datalist id="entry-parties">
                                    {parties.map((party) => (
                                        <option key={party} value={party} />
                                    ))}
                                </datalist>
                            </label>
                            <label className={field}>
                                <span>Category {optional}</span>
                                <input
                                    name="category"
                                    list="entry-categories"
                                    defaultValue={entry?.category}
                                    maxLength={60}
                                    placeholder="e.g. Rent, Salary, Sales"
                                />
                                <datalist id="entry-categories">
                                    {categories.map((category) => (
                                        <option key={category} value={category} />
                                    ))}
                                </datalist>
                            </label>
                        </div>
                        <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] items-start gap-[14px] max-[620px]:grid-cols-[minmax(0,1fr)]">
                            <label className={field}>
                                <span>Status</span>
                                <select name="status" defaultValue={entry?.status ?? 'done'}>
                                    <option value="done">{statusLabel(kind, 'done')}</option>
                                    <option value="pending">
                                        Pending ({statusLabel(kind, 'pending').toLowerCase()})
                                    </option>
                                </select>
                            </label>
                            <NepalDateInput
                                label="Date"
                                name="entry_date"
                                defaultValue={entry?.entry_date ?? initialDate}
                                required
                                disabled={processing}
                                invalid={!!errors.entry_date}
                            />
                            <NepalDateInput
                                label="Due date (optional)"
                                name="due_date"
                                defaultValue={entry?.due_date ?? ''}
                                disabled={processing}
                                invalid={!!errors.due_date}
                            />
                        </div>
                        <label className={field}>
                            <span>Notes {optional}</span>
                            <textarea name="notes" defaultValue={entry?.notes} rows={2} maxLength={2000} />
                        </label>
                        {Object.entries(errors).map(([key, message]) => (
                            <p className={errorText} role="alert" key={key}>
                                {message}
                            </p>
                        ))}
                        <div className={cn(projectFormActions, projectFormActionsInModal)}>
                            <button className={cn(button, buttonPrimary)} type="submit" disabled={processing}>
                                {processing ? 'Saving…' : entry ? 'Save changes' : 'Add entry'}
                            </button>
                            <button className={button} type="button" onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
