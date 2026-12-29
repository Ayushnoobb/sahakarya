import { Head, Link } from '@inertiajs/react';
import { PencilSimple, TreeStructure, UserCircle, UsersThree } from '@phosphor-icons/react';
import { badge, card, cardEmptyNote, Field, FormDialog, roleLabels, type Role } from '@/components/pages/hr/HRForm';
import Avatar from '@/components/ui/Avatar';
import KpiCard from '@/components/ui/KpiCard';
import TeamLayout from '@/layouts/TeamLayout';
import { pageHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Organization } from '@/types/teams';

type Person = {
    id: number;
    name: string;
    job_title: string;
    role: Role;
    owner: boolean;
    supervisor_id: number | null;
};

// Each branch draws its own connectors: a rail across the siblings and a drop to every card.
const branch =
    "relative flex justify-center pt-6 before:absolute before:top-0 before:left-1/2 before:h-6 before:border-l before:border-line-strong before:content-['']";
const leaf = cn(
    'relative flex flex-col items-center px-[10px] pt-6',
    "before:absolute before:top-0 before:right-1/2 before:h-6 before:w-1/2 before:border-t before:border-line-strong before:content-['']",
    "after:absolute after:top-0 after:left-1/2 after:h-6 after:w-1/2 after:border-t after:border-l after:border-line-strong after:content-['']",
    'first:before:border-0 last:after:border-t-0 only:pt-0 only:before:hidden only:after:hidden',
    'first:after:rounded-tl-[8px] last:before:rounded-tr-[8px] last:before:border-r last:after:border-l-0',
);

/** Everyone below a person, so they cannot be offered as that person's supervisor. */
function below(id: number, reports: Map<number | null, Person[]>): number[] {
    return (reports.get(id) ?? []).flatMap((person) => [person.id, ...below(person.id, reports)]);
}

export default function Hierarchy({
    organization,
    admin,
    profiles,
    memberId,
    people,
}: {
    organization: Organization;
    admin: boolean;
    profiles: boolean;
    memberId: number;
    people: Person[];
}) {
    const base = `/organizations/${organization.id}/hr`;
    const reports = new Map<number | null, Person[]>();
    for (const person of people) {
        reports.set(person.supervisor_id, [...(reports.get(person.supervisor_id) ?? []), person]);
    }
    const top = reports.get(null) ?? [];
    const mine = new Set(below(memberId, reports));
    const supervisors = people.filter((person) => reports.has(person.id)).length;
    const depth = (list: Person[]): number =>
        list.length ? 1 + Math.max(...list.map((person) => depth(reports.get(person.id) ?? []))) : 0;

    const node = (person: Person) => {
        const team = reports.get(person.id) ?? [];
        const excluded = new Set([person.id, ...below(person.id, reports)]);
        return (
            <li key={person.id} className={leaf}>
                <div
                    className={cn(
                        'relative grid w-[190px] justify-items-center gap-[6px] rounded-[18px] border border-line bg-surface px-[14px] pt-4 pb-[14px] text-center shadow-(--shadow-sm)',
                        person.id === memberId && 'border-brand shadow-[0_0_0_3px_var(--tint)]',
                    )}
                >
                    <Avatar name={person.name} size="lg" />
                    <strong className="max-w-full overflow-hidden text-[14px] leading-[1.25] font-[650] text-ellipsis whitespace-nowrap">
                        {profiles || person.id === memberId || mine.has(person.id) ? (
                            <Link className="hover:underline" href={`${base}/employees/${person.id}`}>
                                {person.name}
                            </Link>
                        ) : (
                            person.name
                        )}
                    </strong>
                    <span className="max-w-full overflow-hidden text-[12.5px] text-ellipsis whitespace-nowrap text-ink-3">
                        {person.job_title || 'No job title'}
                    </span>
                    <span className="flex flex-wrap justify-center gap-1">
                        {person.owner && <span className={badge()}>Owner</span>}
                        {!person.owner && person.role !== 'employee' && (
                            <span className={badge()}>{roleLabels[person.role]}</span>
                        )}
                        {team.length > 0 && (
                            <span className={badge()}>
                                {team.length} {team.length === 1 ? 'report' : 'reports'}
                            </span>
                        )}
                    </span>
                    {admin && (
                        <div className="absolute top-[6px] right-[6px]">
                            <FormDialog
                                triggerClassName="min-h-[28px] min-w-auto border-transparent bg-transparent p-[6px] text-ink-3 shadow-none hover:text-ink"
                                triggerLabel={`Set supervisor of ${person.name}`}
                                trigger={<PencilSimple size={14} aria-hidden />}
                                title={`Supervisor · ${person.name}`}
                                description="Who this person reports to. Their own reports move with them."
                                action={`${base}/members/${person.id}/supervisor`}
                                method="put"
                                label="Save"
                            >
                                <Field label="Reports to">
                                    <select name="supervisor_id" defaultValue={person.supervisor_id ?? ''}>
                                        <option value="">No supervisor (top of the chart)</option>
                                        {people
                                            .filter((other) => !excluded.has(other.id))
                                            .map((other) => (
                                                <option key={other.id} value={other.id}>
                                                    {other.name}
                                                    {other.job_title ? ` · ${other.job_title}` : ''}
                                                </option>
                                            ))}
                                    </select>
                                </Field>
                            </FormDialog>
                        </div>
                    )}
                </div>
                {team.length > 0 && <ul className={cn(branch, 'm-0 list-none p-0 pt-6')}>{team.map(node)}</ul>}
            </li>
        );
    };

    return (
        <TeamLayout>
            <Head title={`Hierarchy · ${organization.name}`} />
            <header className={pageHeading}>
                <div>
                    <h1>Organization hierarchy</h1>
                    <p>
                        Who reports to whom in {organization.name}.
                        {mine.size > 0 &&
                            !profiles &&
                            ' Open anyone below you to see their attendance, leave and tasks.'}
                        {admin && ' Use the pencil on a card to set that person’s supervisor.'}
                    </p>
                </div>
            </header>
            <div className="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
                <KpiCard label="People" value={String(people.length)} tone="cyan" icon={UsersThree} />
                <KpiCard label="Supervisors" value={String(supervisors)} tone="purple" icon={UserCircle} />
                <KpiCard label="Levels" value={String(depth(top))} tone="orange" icon={TreeStructure} />
                <KpiCard
                    label="Without a supervisor"
                    value={String(top.length)}
                    note="Shown at the top of the chart"
                    tone="green"
                    icon={UserCircle}
                />
            </div>
            <section className={cn(card, 'overflow-x-auto')}>
                {people.length ? (
                    <div className="flex w-max min-w-full justify-center gap-6 pb-2">
                        {top.map((person) => (
                            <ul key={person.id} className="m-0 flex list-none p-0">
                                {node(person)}
                            </ul>
                        ))}
                    </div>
                ) : (
                    <p className={cardEmptyNote}>No one is enrolled in HR yet.</p>
                )}
            </section>
        </TeamLayout>
    );
}
