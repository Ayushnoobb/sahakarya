import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check } from '@phosphor-icons/react';
import { profileMenuItem, profilePopup, profilePositioner, statusDot, workspaceName } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { taskStatuses, type TaskStatus } from './taskTypes';

export const statusTrigger =
    'inline-flex max-w-full cursor-pointer items-center gap-[7px] rounded-full border border-line bg-surface py-[3px] pr-2 pl-[7px] text-left [overflow-wrap:anywhere] whitespace-normal text-ink-2 transition-[background,border-color] duration-[120ms] ease-[ease] hover:border-ink-4 hover:bg-surface-2 disabled:cursor-wait [.is-guest_&]:pointer-events-none';
export const statusCaret = 'text-ink-4 [.is-guest_&]:hidden';

export default function TaskStatusMenu({
    value,
    onChange,
    disabled,
    label = 'Task status',
}: {
    value: TaskStatus;
    onChange: (value: TaskStatus) => void;
    disabled?: boolean;
    label?: string;
}) {
    const current = taskStatuses.find((status) => status.value === value)!;
    return (
        <Menu.Root>
            <Menu.Trigger className={statusTrigger} disabled={disabled} aria-label={label}>
                <span className={statusDot} style={{ background: current.color }} />
                {current.label}
                <CaretDown size={12} className={statusCaret} />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner sideOffset={6} className={profilePositioner}>
                    <Menu.Popup className={cn('teamspace', profilePopup)}>
                        <Menu.RadioGroup value={value} onValueChange={onChange}>
                            {taskStatuses.map((status) => (
                                <Menu.RadioItem
                                    key={status.value}
                                    value={status.value}
                                    closeOnClick
                                    className={profileMenuItem}
                                >
                                    <span className={statusDot} style={{ background: status.color }} />
                                    <span className={workspaceName}>{status.label}</span>
                                    <Menu.RadioItemIndicator>
                                        <Check size={15} />
                                    </Menu.RadioItemIndicator>
                                </Menu.RadioItem>
                            ))}
                        </Menu.RadioGroup>
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    );
}
