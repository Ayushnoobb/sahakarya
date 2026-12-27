import { Head, Link } from '@inertiajs/react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { taskStatuses, type TaskStatus } from '@/components/pages/projects/taskTypes';
import TeamLayout from '@/layouts/TeamLayout';
import { button, iconButton, pageHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';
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

export default function Calendar({ team, month, today, tasks, shifts, leave }: Props) {
    const [year, monthNumber] = month.split('-').map(Number);
    const first = new Date(Date.UTC(year, monthNumber - 1, 1));
    const start = new Date(first);
    start.setUTCDate(1 - ((first.getUTCDay() + 6) % 7));
    const days = Array.from({ length: 42 }, (_, index) => {
        const day = new Date(start);
        day.setUTCDate(start.getUTCDate() + index);
        return day.toISOString().slice(0, 10);
    });
    // Drop a trailing week that belongs entirely to the next month.
    const visible = days[35].slice(0, 7) === month ? days : days.slice(0, 35);
    const base = `/teams/${team.id}`;
    const shifted = (offset: number) => new Date(Date.UTC(year, monthNumber - 1 + offset, 1)).toISOString().slice(0, 7);
    const title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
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
                        href={`${base}/calendar?month=${shifted(-1)}`}
                        className={iconButton}
                        aria-label="Previous month"
                    >
                        <CaretLeft size={17} />
                    </Link>
                    <Link href={`${base}/calendar`} className={cn(button, 'max-[760px]:text-[11px]')}>
                        Today
                    </Link>
                    <Link href={`${base}/calendar?month=${shifted(1)}`} className={iconButton} aria-label="Next month">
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
                        const dim = day.slice(0, 7) === month ? '' : 'opacity-55';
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
                                    {Number(day.slice(8))}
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
