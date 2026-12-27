import { Head, Link } from '@inertiajs/react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { taskStatuses, type TaskStatus } from '@/components/pages/projects/taskTypes';
import TeamLayout from '@/layouts/TeamLayout';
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
            <header className="ts-page-heading">
                <div>
                    <h1>{title}</h1>
                    <p>
                        Task due dates for {team.name}
                        {hasHR ? ', with your shifts and approved leave.' : '.'}
                    </p>
                </div>
                <nav className="sk-cal-nav" aria-label="Change month">
                    <Link
                        href={`${base}/calendar?month=${shifted(-1)}`}
                        className="ts-icon-button"
                        aria-label="Previous month"
                    >
                        <CaretLeft size={17} />
                    </Link>
                    <Link href={`${base}/calendar`} className="ts-button">
                        Today
                    </Link>
                    <Link
                        href={`${base}/calendar?month=${shifted(1)}`}
                        className="ts-icon-button"
                        aria-label="Next month"
                    >
                        <CaretRight size={17} />
                    </Link>
                </nav>
            </header>
            <div className="sk-cal" role="grid" aria-label={title}>
                <div className="sk-cal-head" role="row">
                    {weekdays.map((day) => (
                        <span key={day} role="columnheader">
                            {day}
                        </span>
                    ))}
                </div>
                <div className="sk-cal-grid">
                    {visible.map((day) => {
                        const dayTasks = (tasks ?? []).filter((task) => task.due_date.slice(0, 10) === day);
                        const shift = (shifts ?? []).find((item) => item.work_date === day);
                        const off = (leave ?? []).find((item) => item.starts_on <= day && item.ends_on >= day);
                        return (
                            <div
                                key={day}
                                role="gridcell"
                                className={`sk-cal-day${day.slice(0, 7) === month ? '' : ' is-outside'}${day === today ? ' is-today' : ''}`}
                            >
                                <time dateTime={day}>{Number(day.slice(8))}</time>
                                {off && <span className="sk-cal-item is-leave">{off.policy}</span>}
                                {shift && (
                                    <span className="sk-cal-item is-shift" title={shift.name}>
                                        {shift.starts_at}–{shift.ends_at}
                                    </span>
                                )}
                                {dayTasks.slice(0, 3).map((task) => (
                                    <Link
                                        key={task.id}
                                        href={`${base}/projects/${task.project_id}?task=${task.id}`}
                                        className={`sk-cal-item is-task${task.mine ? ' is-mine' : ''}${task.status === 'completed' ? ' is-done' : ''}`}
                                        title={`${task.title} · ${task.project}`}
                                    >
                                        <i
                                            style={{
                                                background: taskStatuses.find((item) => item.value === task.status)
                                                    ?.color,
                                            }}
                                        />
                                        {task.title}
                                    </Link>
                                ))}
                                {dayTasks.length > 3 && <small>+{dayTasks.length - 3} more</small>}
                            </div>
                        );
                    })}
                </div>
            </div>
            <ul className="sk-cal-legend" aria-label="Legend">
                <li>
                    <span className="sk-cal-item is-task is-mine">Assigned to you</span>
                </li>
                <li>
                    <span className="sk-cal-item is-task">Team task</span>
                </li>
                {hasHR && (
                    <>
                        <li>
                            <span className="sk-cal-item is-shift">Shift</span>
                        </li>
                        <li>
                            <span className="sk-cal-item is-leave">Leave</span>
                        </li>
                    </>
                )}
            </ul>
        </TeamLayout>
    );
}
