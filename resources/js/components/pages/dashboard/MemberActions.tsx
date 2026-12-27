import { Menu } from '@base-ui/react/menu';
import { router } from '@inertiajs/react';
import { DotsThreeVertical, IdentificationCard, PencilSimple, UserMinus, UserPlus } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { Field, HRForm } from '@/components/pages/hr/HRForm';
import FormModal from '@/components/ui/FormModal';
import { deleteOption, hrDialogForm, iconButton, profileMenuItem, profilePopup, profilePositioner } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Member, Staffing } from './types';

/** The HR menu on a branch member's row: their profile, and for the owner their HR details. */
export default function MemberActions({ member, staffing }: { member: Member; staffing: Staffing }) {
    const [action, setAction] = useState<'details' | 'remove' | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const hr = `/organizations/${staffing.organization_id}/hr`;
    const employee = member.employee;
    if (!employee && !staffing.manage) return null;
    function close() {
        setAction(null);
        trigger.current?.focus();
    }
    return (
        <>
            <Menu.Root>
                <Menu.Trigger ref={trigger} className={iconButton} aria-label={`Options for ${member.name}`}>
                    <DotsThreeVertical size={18} weight="bold" />
                </Menu.Trigger>
                <Menu.Portal>
                    <Menu.Positioner align="end" sideOffset={6} className={profilePositioner}>
                        <Menu.Popup className={cn('teamspace', profilePopup)}>
                            {employee && (
                                <Menu.Item
                                    className={profileMenuItem}
                                    onClick={() => router.visit(`${hr}/employees/${employee.id}`)}
                                >
                                    <IdentificationCard size={17} />
                                    View profile
                                </Menu.Item>
                            )}
                            {staffing.manage && (
                                <Menu.Item className={profileMenuItem} onClick={() => setAction('details')}>
                                    {employee ? <PencilSimple size={17} /> : <UserPlus size={17} />}
                                    {employee ? 'Edit HR details' : 'Add to HR'}
                                </Menu.Item>
                            )}
                            {staffing.manage && employee && (
                                <Menu.Item
                                    className={cn(profileMenuItem, deleteOption)}
                                    onClick={() => setAction('remove')}
                                >
                                    <UserMinus size={17} />
                                    Remove from HR
                                </Menu.Item>
                            )}
                        </Menu.Popup>
                    </Menu.Positioner>
                </Menu.Portal>
            </Menu.Root>
            {action === 'details' && (
                <FormModal
                    id={`hr-details-${member.id}`}
                    title={employee ? `HR details · ${member.name}` : `Add ${member.name} to HR`}
                    description={
                        employee
                            ? 'Job title and HR role across the organization.'
                            : 'Adds them to attendance, leave and payroll for the organization.'
                    }
                    onClose={close}
                >
                    <HRForm
                        action={`${hr}/people/${member.id}`}
                        method="put"
                        label={employee ? 'Save' : 'Add to HR'}
                        className={hrDialogForm}
                        onCancel={close}
                        onSuccess={close}
                    >
                        <Field label="Job title">
                            <input
                                name="job_title"
                                maxLength={100}
                                defaultValue={employee?.job_title}
                                placeholder="Optional"
                            />
                        </Field>
                        <Field label="HR role">
                            <select name="role" defaultValue={employee?.role ?? 'employee'}>
                                <option value="employee">Employee</option>
                                <option value="hr_admin">HR admin</option>
                            </select>
                        </Field>
                    </HRForm>
                </FormModal>
            )}
            {action === 'remove' && employee && (
                <FormModal
                    id={`hr-remove-${member.id}`}
                    title={`Remove ${member.name} from HR?`}
                    description="They lose attendance, leave and payroll access. Their records are kept, and they stay in this branch."
                    onClose={close}
                >
                    <HRForm
                        action={`${hr}/members/${employee.id}?return_to=people`}
                        method="delete"
                        label="Remove from HR"
                        className={hrDialogForm}
                        danger
                        onCancel={close}
                        onSuccess={close}
                    />
                </FormModal>
            )}
        </>
    );
}
