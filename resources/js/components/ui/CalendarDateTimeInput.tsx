import { useState } from 'react';
import { Field } from '@/components/pages/hr/HRForm';
import { NepalDateInput } from '@/components/pages/hr/NepalDateInput';
import { useCalendar } from '@/lib/calendar';

export default function CalendarDateTimeInput({
    label,
    name,
    defaultValue = '',
}: {
    label: string;
    name: string;
    defaultValue?: string;
}) {
    const calendar = useCalendar();
    const [day, setDay] = useState(defaultValue.slice(0, 10));
    const [time, setTime] = useState(defaultValue.slice(11, 16));
    if (calendar === 'AD') {
        return (
            <Field label={label}>
                <input name={name} type="datetime-local" defaultValue={defaultValue} required />
            </Field>
        );
    }
    return (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(6rem,auto)] items-start gap-2">
            <NepalDateInput label={label} defaultValue={day} onDateChange={setDay} required />
            <Field label="Time (UTC)">
                <input type="time" value={time} onChange={(event) => setTime(event.currentTarget.value)} required />
            </Field>
            <input type="hidden" name={name} value={day && time ? `${day}T${time}` : ''} />
        </div>
    );
}
