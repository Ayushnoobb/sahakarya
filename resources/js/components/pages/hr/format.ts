import { formatCalendarDate, formatPayMonth, useCalendar } from '@/lib/calendar';

export function today() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function useHRDates() {
    const mode = useCalendar();
    function formatDay(day: string, year = true) {
        return formatCalendarDate(day.slice(0, 10), mode, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: year ? 'numeric' : undefined,
        });
    }
    return {
        formatDay,
        formatRange: (from: string, to: string) =>
            from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`,
        formatMonth: (period: string) => formatPayMonth(period, mode),
        formatSpan: (from: string, to: string | null) => {
            const start = `${formatDay(from, false)} · ${clock(from)}`;
            if (!to) return `${start} → still open`;
            const end = from.slice(0, 10) === to.slice(0, 10) ? clock(to) : `${formatDay(to, false)} · ${clock(to)}`;
            return `${start} → ${end} UTC`;
        },
    };
}

export function clock(value: string) {
    return value.slice(11, 16);
}
