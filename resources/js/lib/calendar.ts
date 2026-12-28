import { usePage } from '@inertiajs/react';
import DateConverter from '@remotemerge/nepali-date-converter';
import type { TeamPageProps } from '@/types/teams';

export type CalendarMode = 'AD' | 'BS';

export function calendarScope(props: TeamPageProps, url: string, explicitTeamId?: number) {
    const path = url.split(/[?#]/)[0];
    const orgId = Number(path.match(/^\/organizations\/(\d+)(?:\/|$)/)?.[1]);
    if (orgId) {
        const settings = props.organizationCalendars?.[orgId];
        return {
            mode: settings?.mode === 'BS' ? ('BS' as const) : ('AD' as const),
            endpoint: settings?.canEdit ? `/organizations/${orgId}/calendar-preference` : undefined,
            configured: settings?.mode || 'AD',
            canInherit: false,
        };
    }
    if (path.startsWith('/platform-admin') || path === '/organizations' || path === '/teams/new') {
        return { mode: 'AD' as const, configured: 'AD', canInherit: false };
    }
    const routeTeamId = Number(path.match(/^\/teams\/(\d+)(?:\/|$)/)?.[1]);
    const teamId = explicitTeamId ?? (routeTeamId || props.currentTeamId);
    const team = props.teams?.find(({ id }) => id === teamId) ?? (!teamId ? props.teams?.[0] : undefined);
    const organizationMode = team?.organization_id
        ? props.organizationCalendars?.[team.organization_id]?.mode
        : undefined;
    return {
        mode: (team?.calendar_mode || organizationMode) === 'BS' ? ('BS' as const) : ('AD' as const),
        endpoint:
            team && props.editableTeamCalendars?.includes(team.id)
                ? `/teams/${team.id}/calendar-preference`
                : undefined,
        configured: team?.calendar_mode || (team?.organization_id ? '' : 'AD'),
        canInherit: Boolean(team?.organization_id),
    };
}

export function useCalendar(teamId?: number) {
    const { props, url } = usePage<TeamPageProps>();
    return calendarScope(props, url, teamId).mode;
}

export const bsMonths = [
    'Baishakh',
    'Jestha',
    'Ashadh',
    'Shrawan',
    'Bhadra',
    'Ashwin',
    'Kartik',
    'Mangsir',
    'Poush',
    'Magh',
    'Falgun',
    'Chaitra',
];

export function convertCalendarDate(value: string, to: CalendarMode) {
    if (!value) return '';
    try {
        const converter = new DateConverter(value);
        const { year, month, date } = to === 'BS' ? converter.toBs() : converter.toAd();
        return [year, month, date].map((part) => String(part).padStart(2, '0')).join('-');
    } catch {
        return '';
    }
}

export function formatCalendarDate(value: string | Date, mode: CalendarMode, options: Intl.DateTimeFormatOptions) {
    const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = value instanceof Date ? value : new Date(dateOnly ? value + 'T00:00:00Z' : value);
    if (Number.isNaN(date.getTime())) return '';
    const localeOptions = dateOnly ? { ...options, timeZone: 'UTC' } : options;
    if (mode === 'BS') {
        const day = date.toLocaleDateString('en-CA', { timeZone: localeOptions.timeZone });
        const bs = convertCalendarDate(day, 'BS');
        if (bs) {
            const [year, month, dayOfMonth] = bs.split('-').map(Number);
            const weekday = options.weekday
                ? date.toLocaleDateString('en', { weekday: options.weekday, timeZone: localeOptions.timeZone }) + ', '
                : '';
            return (
                weekday +
                [options.day && dayOfMonth, options.month && bsMonths[month - 1], options.year && year, 'BS']
                    .filter(Boolean)
                    .join(' ')
            );
        }
    }
    return date.toLocaleDateString(undefined, localeOptions);
}

export function formatPayMonth(period: string, mode: CalendarMode) {
    if (!/^\d{4}-\d{2}/.test(period)) return period;
    const monthKey = period.slice(0, 7);
    if (mode === 'BS') {
        const [year, month] = monthKey.split('-').map(Number);
        const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const start = convertCalendarDate(monthKey + '-01', 'BS');
        const end = convertCalendarDate(monthKey + '-' + lastDay, 'BS');
        if (start && end) return `${start} – ${end} BS`;
    }
    return formatCalendarDate(monthKey + '-01', 'AD', { month: 'long', year: 'numeric' });
}
