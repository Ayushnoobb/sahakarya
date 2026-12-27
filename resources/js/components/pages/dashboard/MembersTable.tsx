import { router } from '@inertiajs/react';
import Avatar from '@/components/ui/Avatar';
import type { Member } from './types';

const roles = [
    { value: 'admin', label: 'Admin', access: 'Can invite people' },
    { value: 'member', label: 'Member', access: 'Can edit projects and tasks' },
    { value: 'guest', label: 'Guest', access: 'View and chat only' },
] as const;

export default function MembersTable({
    members,
    teamId,
    canManageRoles,
}: {
    members: Member[];
    teamId: number;
    canManageRoles?: boolean;
}) {
    return (
        <div className="ts-table-wrap">
            <table className="ts-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Role</th>
                        <th>Access</th>
                    </tr>
                </thead>
                <tbody>
                    {members.map((member) => {
                        const role = roles.find((item) => item.value === member.role) ?? roles[1];
                        return (
                            <tr key={member.id}>
                                <td>
                                    <div className="ts-person">
                                        <Avatar name={member.name} />
                                        <div>
                                            <strong>{member.name}</strong>
                                            <span>{member.email}</span>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    {member.owner ? (
                                        <span className="ts-role ts-owner">Owner</span>
                                    ) : canManageRoles ? (
                                        <select
                                            className="sk-role-select"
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
                                        <span className="ts-role">{role.label}</span>
                                    )}
                                </td>
                                <td>
                                    <span className="ts-access">
                                        <span />
                                        {member.owner ? 'Full access' : role.access}
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
