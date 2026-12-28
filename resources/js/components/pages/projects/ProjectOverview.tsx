import { ColumnChart } from '@/components/pages/hr/Charts';
import { splitTags } from './TaskTagsInput';
import { taskStatuses, type Category, type Task } from './taskTypes';

type Row = { label: string; value: number; dot?: string };

const figure = [
    'm-0 min-w-0 rounded-[20px] border border-line bg-surface px-[22px] py-5',
    "[--viz-series:#257de0] [:root[data-theme='dark']_&]:[--viz-series:#338ced]",
].join(' ');
const tile = 'rounded-[20px] border border-line bg-surface px-5 py-4';
const priorities = ['urgent', 'high', 'medium', 'low'];
const day = 86_400_000;

function tally(values: string[]): Row[] {
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

/** Horizontal bars, longest first, each labelled with its own count so nothing depends on colour. */
function BarList({ title, hint, rows, empty }: { title: string; hint: string; rows: Row[]; empty: string }) {
    const max = Math.max(...rows.map((row) => row.value), 1);
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    return (
        <figure className={figure}>
            <figcaption className="mb-4 grid gap-[3px]">
                <strong className="text-[14.5px] font-[650]">{title}</strong>
                <span className="text-[12.5px] leading-[1.45] text-ink-3">{hint}</span>
            </figcaption>
            {total === 0 ? (
                <p className="rounded-[16px] border border-dashed border-line p-[18px] text-center text-[13px] text-ink-3">
                    {empty}
                </p>
            ) : (
                <ul className="m-0 grid list-none gap-[10px] p-0">
                    {rows.map((row) => (
                        <li
                            key={row.label}
                            className="grid grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]"
                            title={`${row.label}: ${row.value} of ${total} (${Math.round((row.value / total) * 100)}%)`}
                        >
                            <span className="flex min-w-0 items-center gap-[7px] text-ink-2">
                                {row.dot && (
                                    <i
                                        aria-hidden
                                        className="size-2 shrink-0 rounded-full"
                                        style={{ background: row.dot }}
                                    />
                                )}
                                <span className="overflow-hidden text-ellipsis whitespace-nowrap">{row.label}</span>
                            </span>
                            <span className="h-[14px]">
                                <b
                                    className="block h-full min-w-[2px] rounded-r-[4px] bg-(--viz-series)"
                                    style={{ width: `${(row.value / max) * 100}%` }}
                                />
                            </span>
                            <span className="min-w-[2ch] text-right font-semibold text-ink tabular-nums">
                                {row.value}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </figure>
    );
}

export default function ProjectOverview({ tasks, categories }: { tasks: Task[]; categories: Category[] }) {
    const today = new Date().toLocaleDateString('en-CA');
    const open = tasks.filter((task) => task.status !== 'completed');
    const done = tasks.length - open.length;
    const overdue = open.filter((task) => task.due_date && task.due_date < today).length;
    const unassigned = open.filter((task) => task.assignee_id === null).length;

    const byStatus = taskStatuses.map((status) => ({
        label: status.label,
        dot: status.color,
        value: tasks.filter((task) => task.status === status.value).length,
    }));
    const everyCategory: Row[] = [
        ...categories.map((category) => ({
            label: category.name,
            dot: category.color,
            value: tasks.filter((task) => task.category_id === category.id).length,
        })),
        { label: 'Uncategorized', value: tasks.filter((task) => task.category_id === null).length },
    ];
    const byCategory = everyCategory.filter((row) => row.value > 0 || row.dot);
    const byAssignee = tally(open.map((task) => task.assignee?.name ?? 'Unassigned'));
    const byPriority = priorities.map((level) => ({
        label: level[0].toUpperCase() + level.slice(1),
        value: open.filter((task) => (task.priority ?? 'medium') === level).length,
    }));
    const byScope = tally(tasks.flatMap((task) => splitTags(task.tags))).slice(0, 8);

    // Twelve weeks ending this week, each starting on Monday.
    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime();
    const weeks = Array.from({ length: 12 }, (_, index) => {
        const start = monday - (11 - index) * 7 * day;
        const value = tasks.filter((task) => {
            const created = Date.parse(task.created_at);
            return created >= start && created < start + 7 * day;
        }).length;
        const label = new Date(start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        return { label, value, tip: `Week of ${label}: ${value} ${value === 1 ? 'task' : 'tasks'} added` };
    });

    const tiles = [
        { label: 'Tasks', value: tasks.length, note: `${open.length} open` },
        {
            label: 'Completed',
            value: tasks.length ? `${Math.round((done / tasks.length) * 100)}%` : '–',
            note: `${done} of ${tasks.length} done`,
        },
        { label: 'Overdue', value: overdue, note: overdue ? 'Open and past their due date' : 'Nothing is late' },
        { label: 'Unassigned', value: unassigned, note: 'Open tasks with no owner' },
    ];

    return (
        <div className="grid gap-4">
            <dl className="m-0 grid grid-cols-4 gap-4 max-[900px]:grid-cols-2">
                {tiles.map((item) => (
                    <div key={item.label} className={tile}>
                        <dt className="text-[12.5px] font-semibold text-ink-3">{item.label}</dt>
                        <dd className="m-0 mt-1 text-[28px] leading-[1.15] font-[650] tracking-[-0.03em] tabular-nums">
                            {item.value}
                        </dd>
                        <dd className="m-0 mt-1 text-[12.5px] text-ink-3">{item.note}</dd>
                    </div>
                ))}
            </dl>
            <div className="grid grid-cols-2 gap-4 max-[900px]:grid-cols-[minmax(0,1fr)]">
                <BarList
                    title="Tasks by status"
                    hint="Every task in this project, by where it stands."
                    rows={byStatus}
                    empty="No tasks yet."
                />
                <BarList
                    title="Tasks by category"
                    hint="How the work is spread across this project's columns."
                    rows={byCategory}
                    empty="No tasks yet."
                />
                <BarList
                    title="Open work by person"
                    hint="Tasks not yet completed, by assignee."
                    rows={byAssignee}
                    empty="No open tasks."
                />
                <BarList
                    title="Open work by priority"
                    hint="Tasks not yet completed, most pressing first."
                    rows={byPriority}
                    empty="No open tasks."
                />
                <ColumnChart
                    title="Tasks added per week"
                    hint="New tasks over the last 12 weeks."
                    columns={weeks}
                    unit="tasks"
                    empty="No tasks were added in the last 12 weeks."
                />
                <BarList
                    title="Tasks by scope"
                    hint="The most used scopes in this project."
                    rows={byScope}
                    empty="No task has a scope yet."
                />
            </div>
        </div>
    );
}
