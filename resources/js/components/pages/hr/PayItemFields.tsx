import { useState } from 'react';
import { Field, fieldRow, fieldsetButton } from './HRForm';

export type PayItem = { name: string; amount: number };

export function unitemized(total: number, items?: PayItem[] | null) {
    return total - (items ?? []).reduce((sum, item) => sum + item.amount, 0);
}

export function PayItemFields({ initial, kind }: { initial: PayItem[]; kind: 'bonus' | 'allowance' }) {
    const [rows, setRows] = useState(() => initial.map((item, id) => ({ ...item, id })));
    const [nextId, setNextId] = useState(initial.length);
    return (
        <fieldset>
            <legend>{kind === 'bonus' ? 'Itemized bonuses' : 'Itemized allowances'}</legend>
            {rows.map((row, index) => (
                <div key={row.id} className={fieldRow}>
                    <Field label="Name">
                        <input
                            name={`${kind}_items[${index}][name]`}
                            defaultValue={row.name}
                            maxLength={80}
                            placeholder={kind === 'bonus' ? 'e.g. Festival bonus' : 'e.g. Transport'}
                            required
                        />
                    </Field>
                    <Field label="Amount">
                        <input
                            name={`${kind}_items[${index}][amount]`}
                            type="number"
                            step="0.01"
                            min={0}
                            max={999999999.99}
                            defaultValue={row.amount === 0 ? undefined : (row.amount / 100).toFixed(2)}
                            required
                        />
                    </Field>
                    <button
                        type="button"
                        className={fieldsetButton}
                        onClick={() => setRows(rows.filter((item) => item.id !== row.id))}
                    >
                        Remove
                    </button>
                </div>
            ))}
            {rows.length < 20 && (
                <button
                    type="button"
                    className={fieldsetButton}
                    onClick={() => {
                        setRows([...rows, { id: nextId, name: '', amount: 0 }]);
                        setNextId(nextId + 1);
                    }}
                >
                    Add {kind}
                </button>
            )}
        </fieldset>
    );
}
