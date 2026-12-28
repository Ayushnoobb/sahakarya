import { formatCalendarDate, type CalendarMode } from './calendar';
import { useSyncExternalStore } from 'react';

const noop = () => () => {};

// Server rendering and hydration format in UTC; the browser's own zone takes over once hydrated.
export function useTimeZone(): string | undefined {
    return useSyncExternalStore(
        noop,
        () => undefined,
        () => 'UTC',
    );
}

function dayKey(date: Date, timeZone?: string) {
    return date.toLocaleDateString('en-CA', { timeZone });
}

function daysBetween(from: string, to: string) {
    return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export type DueState = 'overdue' | 'today' | 'soon' | 'later';

export function describeDue(
    dueDate: string,
    timeZone?: string,
    mode: CalendarMode = 'AD',
): { label: string; calendar: string; state: DueState } {
    const days = daysBetween(dayKey(new Date(), timeZone), dueDate);
    const calendar = formatCalendarDate(dueDate, mode, {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });
    if (days < -1) return { label: `${-days} days overdue`, calendar, state: 'overdue' };
    if (days === -1) return { label: 'Due yesterday', calendar, state: 'overdue' };
    if (days === 0) return { label: 'Due today', calendar, state: 'today' };
    if (days === 1) return { label: 'Due tomorrow', calendar, state: 'soon' };
    if (days <= 7) return { label: `Due in ${days} days`, calendar, state: 'soon' };
    return { label: calendar, calendar, state: 'later' };
}

export function dayLabel(iso: string, timeZone?: string, mode: CalendarMode = 'AD') {
    const date = new Date(iso);
    const days = daysBetween(dayKey(date, timeZone), dayKey(new Date(), timeZone));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return formatCalendarDate(date, mode, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
        timeZone,
    });
}

export function sameDay(a: string, b: string, timeZone?: string) {
    return dayKey(new Date(a), timeZone) === dayKey(new Date(b), timeZone);
}

export function clockTime(iso: string, timeZone?: string) {
    return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone });
}

export function shortDate(iso: string, timeZone?: string, mode: CalendarMode = 'AD') {
    return formatCalendarDate(iso, mode, { month: 'short', day: 'numeric', year: 'numeric', timeZone });
}

export function timeAgo(iso: string, mode: CalendarMode = 'AD') {
    const seconds = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604_800) return `${Math.floor(seconds / 86_400)}d ago`;
    return formatCalendarDate(iso, mode, { month: 'short', day: 'numeric' });
}
