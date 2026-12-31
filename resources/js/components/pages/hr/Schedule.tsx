import { NepalDateInput } from './NepalDateInput';
import { Plus } from '@phosphor-icons/react';
import {
    actions,
    badge,
    card,
    cardEmptyNote,
    chip,
    chipName,
    chips,
    EmployeeField,
    Field,
    FormDialog,
    HRForm,
    SectionHead,
    summaryLink,
    who,
    whoDetail,
    type Member,
} from './HRForm';
import { cn } from '@/lib/utils';
import { today, useHRDates } from './format';

export type Shift = { id: number; name: string; starts_at: string; ends_at: string };
export type RosterEntry = { id: number; member_id: number; shift_id: number; work_date: string; published: boolean };

export function Schedule({
    base,

    shifts,
    roster,
    members,
    admin,
    employeeName,
}: {
    base: string;

    shifts: Shift[];
    roster: RosterEntry[];
    members: Member[];
    admin: boolean;
    employeeName: (id: number) => string;
}) {
    const returnToSchedule = '?return_to=' + encodeURIComponent(base + '/schedule');
    const shiftsById = new Map(shifts.map((shift) => [shift.id, shift]));
    const now = today();
    const { formatDay } = useHRDates();
    const days = [...new Set(roster.map((entry) => entry.work_date))].sort();
    const upcoming = days.filter((day) => day >= now);
    const past = days.filter((day) => day < now).reverse();
    const canSchedule = admin && shifts.length > 0 && members.some((member) => member.active);

    const renderDay = (day: string) => (
        <div
            key={day}
            className="grid grid-cols-[76px_minmax(0,1fr)] gap-4 border-t border-line py-[14px] max-[640px]:grid-cols-[1fr] max-[640px]:gap-2"
        >
            <time
                dateTime={day}
                className={cn(
                    'flex flex-col text-[12px] font-semibold text-ink-3 max-[640px]:flex-row max-[640px]:items-baseline max-[640px]:gap-[6px]',
                    day === now && 'text-brand',
                )}
            >
                <b
                    className={cn(
                        'text-[26px] leading-none font-[650] tracking-[-0.04em] text-ink',
                        day === now && 'text-brand',
                    )}
                >
                    {Number(day.slice(8, 10))}
                </b>
                {day === now ? 'Today' : formatDay(day, false)}
            </time>
            <ul className="m-0 list-none p-0">
                {roster
                    .filter((entry) => entry.work_date === day)
                    .map((entry) => {
                        const shift = shiftsById.get(entry.shift_id);
                        return (
                            <li
                                key={entry.id}
                                className="m-0 mb-2 flex flex-wrap items-center gap-3 rounded-[14px] border-0 bg-surface-2 px-[14px] py-3 text-[14px] leading-[1.5]"
                            >
                                <span className={who}>
                                    <strong>{employeeName(entry.member_id)}</strong>
                                    <small className={whoDetail}>
                                        {shift?.name}
                                        {shift && ` · ${shift.starts_at}–${shift.ends_at}`}
                                    </small>
                                </span>
                                <span className={badge(entry.published ? 'good' : 'draft')}>
                                    {entry.published ? 'Published' : 'Draft'}
                                </span>
                                {admin && (
                                    <div className={actions}>
                                        {!entry.published && (
                                            <HRForm
                                                action={base + '/roster/' + entry.id + returnToSchedule}
                                                method="patch"
                                                label="Publish"
                                            />
                                        )}
                                        <HRForm action={base + '/roster/' + entry.id + returnToSchedule} method="delete" label="Remove" />
                                    </div>
                                )}
                            </li>
                        );
                    })}
            </ul>
        </div>
    );

    return (
        <>
            <section className={card}>
                <SectionHead
                    title="Roster"
                    hint={
                        admin
                            ? 'Shifts start as drafts. Employees see a shift once you publish it.'
                            : 'Your published shifts.'
                    }
                >
                    {canSchedule && (
                        <FormDialog
                            primary
                            trigger={
                                <>
                                    <Plus size={15} weight="bold" /> Schedule a shift
                                </>
                            }
                            title="Schedule a shift"
                            description="The shift is saved as a draft until you publish it."
                            action={base + '/roster' + returnToSchedule}
                            label="Save draft shift"
                        >
                            <EmployeeField members={members} />
                            <Field label="Shift">
                                <select name="shift_id" required defaultValue="">
                                    <option value="" disabled>
                                        Select a shift
                                    </option>
                                    {shifts.map((shift) => (
                                        <option key={shift.id} value={shift.id}>
                                            {shift.name} · {shift.starts_at}–{shift.ends_at}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <NepalDateInput label="Work date" name="work_date" defaultValue={now} required />
                        </FormDialog>
                    )}
                </SectionHead>
                {admin && shifts.length === 0 && (
                    <p className={cardEmptyNote}>
                        Start by adding a shift template below, such as “Morning 09:00–17:00”. Then you can assign it to
                        people here.
                    </p>
                )}
                {shifts.length > 0 && upcoming.length === 0 && (
                    <p className={cardEmptyNote}>No upcoming shifts{admin ? ' scheduled yet.' : '.'}</p>
                )}
                {upcoming.map(renderDay)}
                {past.length > 0 && (
                    <details className="mt-[10px]">
                        <summary
                            className={cn(
                                summaryLink,
                                'mt-[6px] inline-flex items-center gap-2 [details[open]>&]:mb-2',
                            )}
                        >
                            Earlier shifts{' '}
                            <span className="rounded-full bg-surface-2 px-2 py-px text-[11.5px]">{past.length}</span>
                        </summary>
                        {past.map(renderDay)}
                    </details>
                )}
            </section>
            <section className={card}>
                {admin && shifts.length > 0 && (
                    <div className="mb-5 border-b border-line pb-5">
                        <SectionHead title="Assign default shift" hint="Assign a reusable shift to an employee. Dated roster entries can still override it." />
                        <HRForm action={base + '/shift-assignments'} label="Assign shift">
                            <EmployeeField members={members} />
                            <Field label="Shift">
                                <select name="shift_id" required defaultValue="">
                                    <option value="" disabled>Select a shift</option>
                                    {shifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.name} · {shift.starts_at}–{shift.ends_at}</option>)}
                                </select>
                            </Field>
                        </HRForm>
                    </div>
                )}
                <SectionHead title="Shift templates" hint="Reusable working hours you assign on the roster.">
                    {admin && (
                        <FormDialog
                            trigger={
                                <>
                                    <Plus size={15} weight="bold" /> New template
                                </>
                            }
                            title="New shift template"
                            description="Name the shift and set its working hours."
                            action={base + '/shifts' + returnToSchedule}
                            label="Create shift"
                        >
                            <Field label="Shift name">
                                <input name="name" required maxLength={100} placeholder="e.g. Morning" />
                            </Field>
                            <Field label="Start time">
                                <input name="starts_at" type="time" required />
                            </Field>
                            <Field label="End time">
                                <input name="ends_at" type="time" required />
                            </Field>
                        </FormDialog>
                    )}
                </SectionHead>
                {shifts.length === 0 && <p className={cardEmptyNote}>No shift templates yet.</p>}
                <div className={chips}>
                    {shifts.map((shift) => (
                        <span key={shift.id} className={chip}>
                            <b className={chipName}>{shift.name}</b>
                            {shift.starts_at}–{shift.ends_at}
                        </span>
                    ))}
                </div>
            </section>
        </>
    );
}
