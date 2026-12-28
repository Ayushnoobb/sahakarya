import { Head, Link } from '@inertiajs/react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { taskStatuses, type TaskStatus } from '@/components/pages/projects/taskTypes';
import TeamLayout from '@/layouts/TeamLayout';
import { button, iconButton, pageHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { bsMonths, convertCalendarDate, useCalendar } from '@/lib/calendar';
import type { Team } from '@/types/teams';

type CalendarTask = {
    id: number;
    project_id: number;
    project: string;
    title: string;
    status: TaskStatus;
    mine: boolean;
    due_date: string;
};
type Shift = { work_date: string; name: string; starts_at: string; ends_at: string };
type Leave = { starts_on: string; ends_on: string; policy: string };
type Props = {
    team: Team;
    month: string;
    anchor: string;
    today: string;
    tasks: CalendarTask[] | null;
    shifts: Shift[] | null;
    leave: Leave[] | null;
};

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const calItem =
    'flex min-w-0 items-center gap-1.5 overflow-hidden rounded-[7px] bg-surface-2 px-[7px] py-[3px] text-[11.5px] font-[550] text-ellipsis whitespace-nowrap text-ink-2 max-[760px]:px-1 max-[760px]:py-0.5 max-[760px]:text-[10px]';
const calTask = 'block';
const calMine = 'bg-[color-mix(in_srgb,var(--brand)_14%,var(--surface))] font-[650] text-ink';
const calShift =
    "bg-[#cdeefb] font-mono text-[11px] text-[#0b3b4d] max-[760px]:text-[11px] [:root[data-theme='dark']_&]:bg-[#10323f] [:root[data-theme='dark']_&]:text-[#a9e4fb]";
const calLeave =
    "bg-[#ffe9a8] text-[#4d3a00] [:root[data-theme='dark']_&]:bg-[#40330f] [:root[data-theme='dark']_&]:text-[#ffdf85]";

function calendarMonth(month: string, anchor: string, bsMode: boolean) {
    const bs = bsMode ? convertCalendarDate(anchor, 'BS') : '';
    if (bs) {
        const [year, number] = bs.split('-').map(Number);
        const firstInBS = (offset: number) => {
            const serial = year * 12 + number - 1 + offset;
            return convertCalendarDate(`${Math.floor(serial / 12)}-${(serial % 12) + 1}-01`, 'AD');
        };
        const first = firstInBS(0);
        const next = firstInBS(1);
        if (first && next) {
            const end = new Date(next + 'T00:00:00Z');
            end.setUTCDate(end.getUTCDate() - 1);
            const previous = firstInBS(-1);
            return {
                first,
                end: end.toISOString().slice(0, 10),
                title: `${bsMonths[number - 1]} ${year} BS`,
                previous: previous ? `?date=${previous}` : '',
                next: `?date=${next}`,
                day: (value: string) => Number(convertCalendarDate(value, 'BS').slice(-2)) || Number(value.slice(8)),
            };
        }
    }
    const [year, number] = month.split('-').map(Number);
    const shifted = (offset: number) => new Date(Date.UTC(year, number - 1 + offset, 1));
    return {
        first: month + '-01',
        end: new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10),
        title: shifted(0).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }),
        previous: `?month=${shifted(-1).toISOString().slice(0, 7)}`,
        next: `?month=${shifted(1).toISOString().slice(0, 7)}`,
        day: (value: string) => Number(value.slice(8)),
    };
}

export default function Calendar({ team, month, anchor, today, tasks, shifts, leave }: Props) {
    const mode = useCalendar();
    const period = calendarMonth(month, anchor, mode === 'BS');
    const start = new Date(period.first + 'T00:00:00Z');
    const end = new Date(period.end + 'T00:00:00Z');
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    end.setUTCDate(end.getUTCDate() + ((7 - end.getUTCDay()) % 7));
    const visible = Array.from({ length: Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1 }, (_, index) =>
        new Date(start.getTime() + index * 86_400_000).toISOString().slice(0, 10),
    );
    const base = `/teams/${team.id}`;
    const title = period.title;
    const hasHR = !!(shifts?.length || leave?.length);

    return (
        <TeamLayout teamId={team.id}>
            <Head title={`Calendar · ${team.name}`} />
            <header className={pageHeading}>
                <div>
                    <h1 className="m-0 font-sans text-[30px] leading-[1.15] font-[650] tracking-[-0.035em] [overflow-wrap:anywhere]">
                        {title}
                    </h1>
                    <p>
                        Task due dates for {team.name}
                        {hasHR ? ', with your shifts and approved leave.' : '.'}
                    </p>
                </div>
                <nav className="flex items-center gap-1.5" aria-label="Change month">
                    <Link
                        href={`${base}/calendar${period.previous}`}
                        className={iconButton}
                        aria-label="Previous month"
                    >
                        <CaretLeft size={17} />
                    </Link>
                    <Link href={`${base}/calendar`} className={cn(button, 'max-[760px]:text-[11px]')}>
                        Today
                    </Link>
                    <Link href={`${base}/calendar${period.next}`} className={iconButton} aria-label="Next month">
                        <CaretRight size={17} />
                    </Link>
                </nav>
            </header>
            <div
                className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-(--shadow-sm)"
                role="grid"
                aria-label={title}
            >
                <div className="grid grid-cols-[repeat(7,minmax(0,1fr))]" role="row">
                    {weekdays.map((day) => (
                        <span
                            key={day}
                            role="columnheader"
                            className="px-3 pt-3 pb-2.5 text-[11.5px] font-[650] tracking-[0.06em] text-ink-3 uppercase max-[760px]:px-1.5 max-[760px]:text-[10px]"
                        >
                            {day}
                        </span>
                    ))}
                </div>
                <div className="grid grid-cols-[repeat(7,minmax(0,1fr))]">
                    {visible.map((day) => {
                        const dayTasks = (tasks ?? []).filter((task) => task.due_date.slice(0, 10) === day);
                        const shift = (shifts ?? []).find((item) => item.work_date === day);
                        const off = (leave ?? []).find((item) => item.starts_on <= day && item.ends_on >= day);
                        const dim = day >= period.first && day <= period.end ? '' : 'opacity-55';
                        return (
                            <div
                                key={day}
                                role="gridcell"
                                className={cn(
                                    'flex min-h-[118px] min-w-0 flex-col gap-1 border-t border-l border-line p-2 max-[760px]:min-h-[78px] max-[760px]:p-[5px] [&:nth-child(7n+1)]:border-l-0',
                                    dim && 'bg-surface-2',
                                )}
                            >
                                <time
                                    dateTime={day}
                                    className={cn(
                                        'grid h-[26px] min-w-[26px] place-items-center self-start rounded-full text-[12.5px] font-semibold text-ink-2',
                                        day === today && 'bg-ink text-surface',
                                        dim,
                                    )}
                                >
                                    {period.day(day)}
                                </time>
                                {off && <span className={cn(calItem, calLeave, dim)}>{off.policy}</span>}
                                {shift && (
                                    <span className={cn(calItem, calShift, dim)} title={shift.name}>
                                        {shift.starts_at}–{shift.ends_at}
                                    </span>
                                )}
                                {dayTasks.slice(0, 3).map((task) => (
                                    <Link
                                        key={task.id}
                                        href={`${base}/projects/${task.project_id}?task=${task.id}`}
                                        className={cn(
                                            calItem,
                                            calTask,
                                            'hover:bg-line hover:text-ink',
                                            task.mine && calMine,
                                            dim,
                                            task.status === 'completed' && 'line-through opacity-60',
                                        )}
                                        title={`${task.title} · ${task.project}`}
                                    >
                                        <i
                                            className="mr-1.5 inline-block size-1.5 shrink-0 rounded-full align-middle max-[760px]:mr-[3px]"
                                            style={{
                                                background: taskStatuses.find((item) => item.value === task.status)
                                                    ?.color,
                                            }}
                                        />
                                        {task.title}
                                    </Link>
                                ))}
                                {dayTasks.length > 3 && (
                                    <small className={cn('pl-1.5 text-[11px] text-ink-3', dim)}>
                                        +{dayTasks.length - 3} more
                                    </small>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
            <ul className="mx-0 mt-3.5 mb-0 flex list-none flex-wrap gap-2.5 p-0" aria-label="Legend">
                <li>
                    <span className={cn(calItem, calTask, calMine)}>Assigned to you</span>
                </li>
                <li>
                    <span className={cn(calItem, calTask)}>Team task</span>
                </li>
                {hasHR && (
                    <>
                        <li>
                            <span className={cn(calItem, calShift)}>Shift</span>
                        </li>
                        <li>
                            <span className={cn(calItem, calLeave)}>Leave</span>
                        </li>
                    </>
                )}
            </ul>
        </TeamLayout>
    );
}
