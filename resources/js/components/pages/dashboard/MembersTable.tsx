import type { Member } from './types';

export default function MembersTable({ members }: { members: Member[] }) {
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
                    {members.map((member, index) => (
                        <tr key={member.id}>
                            <td>
                                <div className="ts-person">
                                    <span className={`ts-avatar ts-avatar-${index % 4}`}>
                                        {member.name
                                            .split(' ')
                                            .map((part) => part[0])
                                            .slice(0, 2)
                                            .join('')
                                            .toUpperCase()}
                                    </span>
                                    <div>
                                        <strong>{member.name}</strong>
                                        <span>{member.email}</span>
                                    </div>
                                </div>
                            </td>
                            <td>
                                <span className={member.owner ? 'ts-role ts-owner' : 'ts-role'}>
                                    {member.owner ? 'Owner' : 'Member'}
                                </span>
                            </td>
                            <td>
                                <span className="ts-access">
                                    <span />
                                    Active
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
