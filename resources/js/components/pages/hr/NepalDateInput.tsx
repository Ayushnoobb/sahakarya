import { useId, useRef, useState, type ChangeEvent } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { hrDialogField } from '@/lib/ui';
import { today } from './format';
import { bsMonths, convertCalendarDate, useCalendar } from '@/lib/calendar';

function bikramDate(value: string) {
    return convertCalendarDate(value, 'BS');
}

function monthDays(year: number, month: number) {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    return Array.from({ length: 32 }, (_, index) => {
        const bs = prefix + String(index + 1).padStart(2, '0');
        return { day: index + 1, bs, ad: bikramDateToGregorian(bs) };
    }).filter((day) => day.ad);
}

function bikramDateToGregorian(value: string) {
    const converted = convertCalendarDate(value, 'AD');
    return converted && bikramDate(converted) === value ? converted : '';
}

function BikramCalendar({
    initial,
    min,
    max,
    onSelect,
}: {
    initial: string;
    min?: string;
    max?: string;
    onSelect: (bs: string, ad: string) => void;
}) {
    const [initialYear, initialMonth] = initial.split('-').map(Number);
    const [view, setView] = useState(initialYear * 12 + initialMonth - 1);
    const year = Math.floor(view / 12);
    const month = view % 12;
    const days = monthDays(year, month);
    const leading = days.length ? new Date(days[0].ad + 'T00:00:00Z').getUTCDay() : 0;

    return (
        <div className="mt-2 max-w-xs rounded-xl border border-line bg-surface p-2">
            <div className="mb-2 flex items-center justify-between">
                <button
                    type="button"
                    aria-label="Previous BS month"
                    disabled={view === 1975 * 12}
                    onClick={() => setView(view - 1)}
                    className="grid size-8 place-items-center rounded-lg hover:bg-surface-2 disabled:opacity-30"
                >
                    <CaretLeft />
                </button>
                <span aria-live="polite" className="text-sm font-semibold">
                    {bsMonths[month]} {year}
                </span>
                <button
                    type="button"
                    aria-label="Next BS month"
                    disabled={view === 2099 * 12 + 11}
                    onClick={() => setView(view + 1)}
                    className="grid size-8 place-items-center rounded-lg hover:bg-surface-2 disabled:opacity-30"
                >
                    <CaretRight />
                </button>
            </div>
            <div className="grid grid-cols-7 text-center text-[11px] text-ink-3">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                    <span key={day}>{day}</span>
                ))}
                {Array.from({ length: leading }, (_, index) => (
                    <span key={index} />
                ))}
                {days.map(({ day, ad, bs }) => (
                    <button
                        key={bs}
                        type="button"
                        aria-label={`${day} ${bsMonths[month]} ${year} BS`}
                        aria-pressed={initial === bs}
                        disabled={Boolean((min && ad < min) || (max && ad > max))}
                        className="aspect-square rounded-lg text-xs text-ink hover:bg-surface-2 aria-pressed:bg-ink aria-pressed:text-surface disabled:opacity-30"
                        onClick={() => onSelect(bs, ad)}
                    >
                        {day}
                    </button>
                ))}
            </div>
        </div>
    );
}

export function NepalDateInput({
    label,
    name,
    defaultValue = '',
    min,
    max,
    required,
    disabled,
    invalid,
    onDateChange,
}: {
    label: string;
    name?: string;
    defaultValue?: string;
    min?: string;
    max?: string;
    required?: boolean;
    disabled?: boolean;
    invalid?: boolean;
    onDateChange?: (date: string) => void;
}) {
    const id = useId();
    const bsInput = useRef<HTMLInputElement>(null);
    const calendar = useCalendar();
    const [ad, setAd] = useState(defaultValue);
    const [bs, setBs] = useState(() => bikramDate(defaultValue));
    const [pickerOpen, setPickerOpen] = useState(false);

    function changeDate(event: ChangeEvent<HTMLInputElement>) {
        const value = event.currentTarget.value;
        if (calendar === 'AD') {
            setAd(value);
            onDateChange?.(value);
            setBs(bikramDate(value));
            return;
        }
        const converted = convertCalendarDate(value, 'AD');
        const valid = converted && (!min || converted >= min) && (!max || converted <= max);
        event.currentTarget.setCustomValidity(value && !valid ? 'Enter a valid BS date within the allowed range.' : '');
        setBs(value);
        setAd(valid ? converted : '');
        onDateChange?.(valid ? converted : '');
    }

    return (
        <div className={hrDialogField}>
            <span>
                <label htmlFor={id}>{label}</label>
            </span>
            {calendar === 'AD' ? (
                <input
                    name={name}
                    id={id}
                    type="date"
                    value={ad}
                    min={min}
                    max={max}
                    onChange={changeDate}
                    required={required}
                    disabled={disabled}
                    aria-invalid={invalid}
                />
            ) : (
                <div className="grid gap-2">
                    <input type="hidden" name={name} value={ad} disabled={disabled} />
                    <input
                        id={id}
                        ref={bsInput}
                        type="text"
                        value={bs}
                        placeholder="YYYY-MM-DD BS"
                        onChange={changeDate}
                        required={required}
                        disabled={disabled}
                        aria-invalid={invalid}
                    />
                    {!disabled && (
                        <div className="col-span-full">
                            <button
                                type="button"
                                aria-expanded={pickerOpen}
                                className="text-sm font-medium text-brand-ink hover:underline"
                                onClick={() => setPickerOpen(!pickerOpen)}
                            >
                                {pickerOpen ? 'Close calendar' : 'Choose from BS calendar'}
                            </button>
                            {pickerOpen && (
                                <BikramCalendar
                                    initial={bikramDate(ad) || bikramDate(today()) || '2099-12-01'}
                                    min={min}
                                    max={max}
                                    onSelect={(selectedBs, selectedAd) => {
                                        setBs(selectedBs);
                                        setAd(selectedAd);
                                        onDateChange?.(selectedAd);
                                        setPickerOpen(false);
                                        bsInput.current?.setCustomValidity('');
                                        bsInput.current?.focus();
                                    }}
                                />
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
