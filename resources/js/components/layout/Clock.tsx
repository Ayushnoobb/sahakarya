import { formatCalendarDate, useCalendar } from '@/lib/calendar';
import { useEffect, useState } from 'react';

export default function Clock() {
    const calendar = useCalendar();
    // Starts empty so the server render and the first client render agree; the browser's time fills in after.
    const [now, setNow] = useState<Date | null>(null);

    useEffect(() => {
        setNow(new Date());
        const timer = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    if (!now) return null;

    return (
        <time
            dateTime={now.toISOString()}
            className="mr-1 flex items-baseline gap-2 text-[13px] whitespace-nowrap text-ink-3 max-[860px]:hidden"
        >
            <span className="max-[1100px]:hidden">
                {formatCalendarDate(now, calendar, { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
            <strong className="font-semibold text-ink tabular-nums">
                {now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
            </strong>
        </time>
    );
}
