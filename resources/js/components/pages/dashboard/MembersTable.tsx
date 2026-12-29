import { Link, router } from '@inertiajs/react';
import { roleLabels } from '@/components/pages/hr/HRForm';
import Avatar from '@/components/ui/Avatar';
import { role as roleBadge, roleOwner, table, tableWrap } from '@/lib/ui';
import { cn } from '@/lib/utils';
import MemberActions from './MemberActions';
import type { Member, Staffing } from './types';

const roles = [
    { value: 'admin', label: 'Admin', access: 'Can invite people' },
    { value: 'member', label: 'Member', access: 'Can edit projects and tasks' },
    { value: 'guest', label: 'Guest', access: 'View and chat only' },
] as const;

export default function MembersTable({
    members,
    teamId,
    canManageRoles,
    staffing,
}: {
    members: Member[];
    teamId: number;
    canManageRoles?: boolean;
    staffing?: Staffing;
}) {
    const hr = staffing && `/organizations/${staffing.organization_id}/hr`;
    return (
        <div className={tableWrap}>
            <table className={table}>
                <thead>
                    <tr>
                        <th>Name</th>
                        {staffing && <th>Job title</th>}
                        <th>Role</th>
                        <th>Access</th>
                        {staffing?.profiles && <th aria-label="HR actions" />}
                    </tr>
                </thead>
                <tbody>
                    {members.map((member) => {
                        const role = roles.find((item) => item.value === member.role) ?? roles[1];
                        return (
                            <tr key={member.id}>
                                <td>
                                    <div className="flex min-w-[210px] items-center gap-3">
                                        <Avatar name={member.name} />
                                        <div>
                                            {staffing?.profiles && member.employee ? (
                                                <Link href={`${hr}/employees/${member.employee.id}`} className="group">
                                                    <strong className="block text-[13.5px] font-semibold [overflow-wrap:anywhere] text-ink group-hover:underline">
                                                        {member.name}
                                                    </strong>
                                                </Link>
                                            ) : (
                                                <strong className="block text-[13.5px] font-semibold [overflow-wrap:anywhere] text-ink">
                                                    {member.name}
                                                </strong>
                                            )}
                                            <span className="mt-0.5 block text-[12.5px] [overflow-wrap:anywhere] text-ink-3">
                                                {member.email}
                                            </span>
                                        </div>
                                    </div>
                                </td>
                                {staffing && (
                                    <td className="whitespace-nowrap">
                                        {member.employee?.job_title || '—'}
                                        {member.employee && member.employee.role !== 'employee' && (
                                            <span className={cn(roleBadge, roleOwner, 'ml-2')}>
                                                {roleLabels[member.employee.role]}
                                            </span>
                                        )}
                                    </td>
                                )}
                                <td className={staffing ? 'whitespace-nowrap' : undefined}>
                                    {member.owner ? (
                                        <span className={cn(roleBadge, roleOwner)}>Owner</span>
                                    ) : canManageRoles ? (
                                        <select
                                            className="rounded-[9px] border border-line bg-surface py-[5px] pr-[26px] pl-2.5 text-[13px] text-ink"
                                            aria-label={`Role for ${member.name}`}
                                            value={role.value}
                                            onChange={(event) =>
                                                router.put(
                                                    `/teams/${teamId}/members/${member.membership_id}/role`,
                                                    { role: event.target.value },
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            {roles.map((item) => (
                                                <option key={item.value} value={item.value}>
                                                    {item.label}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <span className={roleBadge}>{role.label}</span>
                                    )}
                                </td>
                                <td>
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-1.5 text-[11px]',
                                            staffing && 'whitespace-nowrap',
                                        )}
                                    >
                                        <span className="size-[7px] rounded-full bg-green [box-shadow:0_0_0_3px_color-mix(in_srgb,var(--green)_22%,transparent)]" />
                                        {member.owner ? 'Full access' : role.access}
                                    </span>
                                </td>
                                {staffing?.profiles && (
                                    <td className="text-right whitespace-nowrap">
                                        <MemberActions member={member} staffing={staffing} />
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
