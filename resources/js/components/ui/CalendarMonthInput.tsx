import { formatPayMonth, useCalendar } from '@/lib/calendar';

export function monthOffset(period: string, offset: number) {
    const [year, month] = period.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 7);
}

export default function CalendarMonthInput({
    name,
    value,
    defaultValue,
    onChange,
    required,
}: {
    name: string;
    value?: string;
    defaultValue?: string;
    onChange?: (period: string) => void;
    required?: boolean;
}) {
    const calendar = useCalendar();
    if (calendar === 'AD') {
        return (
            <input
                type="month"
                name={name}
                value={value}
                defaultValue={defaultValue}
                onChange={(event) => onChange?.(event.currentTarget.value)}
                required={required}
            />
        );
    }
    const current = new Date().toISOString().slice(0, 7);
    const periods = [
        ...new Set([
            ...Array.from({ length: 49 }, (_, index) => monthOffset(current, index - 24)),
            ...(value || defaultValue ? [value || defaultValue || current] : []),
        ]),
    ].sort();
    return (
        <select
            name={name}
            value={value}
            defaultValue={value === undefined ? (defaultValue ?? '') : undefined}
            onChange={(event) => onChange?.(event.currentTarget.value)}
            required={required}
        >
            <option value="">Choose a pay period</option>
            {periods.map((period) => (
                <option key={period} value={period}>
                    {formatPayMonth(period, calendar)}
                </option>
            ))}
        </select>
    );
}
