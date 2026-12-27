import { Plus } from '@phosphor-icons/react';
import { EmployeeField, Field, FormDialog, HRForm, SectionHead, type Member } from './HRForm';
import { today } from './format';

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
    const shiftsById = new Map(shifts.map((shift) => [shift.id, shift]));
    const now = today();
    const days = [...new Set(roster.map((entry) => entry.work_date))].sort();
    const upcoming = days.filter((day) => day >= now);
    const past = days.filter((day) => day < now).reverse();
    const canSchedule = admin && shifts.length > 0 && members.some((member) => member.active);

    const renderDay = (day: string) => (
        <div key={day} className={`sk-roster-day${day === now ? ' is-today' : ''}`}>
            <time dateTime={day}>
                <b>{Number(day.slice(8, 10))}</b>
                {day === now ? 'Today' : dayLabel(day)}
            </time>
            <ul>
                {roster
                    .filter((entry) => entry.work_date === day)
                    .map((entry) => {
                        const shift = shiftsById.get(entry.shift_id);
                        return (
                            <li key={entry.id}>
                                <span className="sk-roster-who">
                                    <strong>{employeeName(entry.member_id)}</strong>
                                    <small>
                                        {shift?.name}
                                        {shift && ` · ${shift.starts_at}–${shift.ends_at}`}
                                    </small>
                                </span>
                                <span className={`sk-hr-badge${entry.published ? ' is-good' : ' is-draft'}`}>
                                    {entry.published ? 'Published' : 'Draft'}
                                </span>
                                {admin && (
                                    <div className="sk-hr-actions">
                                        {!entry.published && (
                                            <HRForm
                                                action={base + '/roster/' + entry.id}
                                                method="patch"
                                                label="Publish"
                                            />
                                        )}
                                        <HRForm action={base + '/roster/' + entry.id} method="delete" label="Remove" />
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
            <section className="ts-onboarding-form">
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
                            action={base + '/roster'}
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
                            <Field label="Work date">
                                <input name="work_date" type="date" defaultValue={now} required />
                            </Field>
                        </FormDialog>
                    )}
                </SectionHead>
                {admin && shifts.length === 0 && (
                    <p className="sk-hr-empty">
                        Start by adding a shift template below, such as “Morning 09:00–17:00”. Then you can assign it to
                        people here.
                    </p>
                )}
                {shifts.length > 0 && upcoming.length === 0 && (
                    <p className="sk-hr-empty">No upcoming shifts{admin ? ' scheduled yet.' : '.'}</p>
                )}
                {upcoming.map(renderDay)}
                {past.length > 0 && (
                    <details className="sk-hr-more">
                        <summary>
                            Earlier shifts <span>{past.length}</span>
                        </summary>
                        {past.map(renderDay)}
                    </details>
                )}
            </section>
            <section className="ts-onboarding-form">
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
                            action={base + '/shifts'}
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
                {shifts.length === 0 && <p className="sk-hr-empty">No shift templates yet.</p>}
                <div className="sk-shift-chips">
                    {shifts.map((shift) => (
                        <span key={shift.id}>
                            <b>{shift.name}</b>
                            {shift.starts_at}–{shift.ends_at}
                        </span>
                    ))}
                </div>
            </section>
        </>
    );
}

function dayLabel(day: string) {
    return new Date(`${day}T00:00:00Z`).toLocaleDateString('en', {
        weekday: 'short',
        month: 'short',
        timeZone: 'UTC',
    });
}
