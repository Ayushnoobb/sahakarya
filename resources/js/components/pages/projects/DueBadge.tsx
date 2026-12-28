import { useCalendar } from '@/lib/calendar';
import { CalendarBlank } from '@phosphor-icons/react';
import { describeDue, useTimeZone } from '@/lib/dates';
import { cn } from '@/lib/utils';

const tones = {
    overdue: 'bg-danger-tint text-danger-ink',
    today: 'bg-warn-tint text-warn-ink',
    soon: 'bg-warn-tint text-warn-ink',
    later: '',
};

export default function DueBadge({
    date,
    done,
    className,
    teamId,
}: {
    date: string;
    done?: boolean;
    className?: string;
    teamId?: number;
}) {
    const calendar = useCalendar(teamId);
    const due = describeDue(date, useTimeZone(), calendar);
    return (
        <span
            className={cn(
                'inline-flex items-center gap-[5px] rounded-[6px] bg-surface-2 px-[7px] py-[2px] text-[11.5px] font-[550] whitespace-nowrap text-ink-3',
                tones[done ? 'later' : due.state],
                className,
            )}
            title={`Due ${date}`}
            suppressHydrationWarning
        >
            <CalendarBlank size={13} aria-hidden="true" />
            {done ? due.calendar : due.label}
        </span>
    );
}
