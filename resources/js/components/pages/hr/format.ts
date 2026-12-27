const utc = { timeZone: 'UTC' } as const;

export function today() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function formatDay(day: string, year = true) {
    return new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: year ? 'numeric' : undefined,
        ...utc,
    });
}

export function formatRange(from: string, to: string) {
    if (from === to) return formatDay(from);
    return `${formatDay(from, from.slice(0, 4) !== to.slice(0, 4))} – ${formatDay(to)}`;
}

export function formatMonth(period: string) {
    if (!/^\d{4}-\d{2}/.test(period)) return period;
    return new Date(`${period.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString('en', {
        month: 'long',
        year: 'numeric',
        ...utc,
    });
}

export function clock(value: string) {
    return value.slice(11, 16);
}

// Punch times are stored and edited in UTC, so they are shown in UTC too.
export function formatSpan(from: string, to: string | null) {
    const start = `${formatDay(from, false)} · ${clock(from)}`;
    if (!to) return `${start} → still open`;
    const end = from.slice(0, 10) === to.slice(0, 10) ? clock(to) : `${formatDay(to, false)} · ${clock(to)}`;
    return `${start} → ${end} UTC`;
}
