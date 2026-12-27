import { CalendarBlank } from '@phosphor-icons/react';
import { describeDue, useTimeZone } from '@/lib/dates';

export default function DueBadge({ date, done }: { date: string; done?: boolean }) {
    const due = describeDue(date, useTimeZone());
    return (
        <span className={`sk-due is-${done ? 'later' : due.state}`} title={`Due ${date}`} suppressHydrationWarning>
            <CalendarBlank size={13} aria-hidden="true" />
            {done ? due.calendar : due.label}
        </span>
    );
}
