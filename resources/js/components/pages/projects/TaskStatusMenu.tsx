import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check } from '@phosphor-icons/react';
import { taskStatuses, type TaskStatus } from './taskTypes';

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
            <Menu.Trigger className="ts-task-status" disabled={disabled} aria-label={label}>
                <span className="ts-status-dot" style={{ background: current.color }} />
                {current.label}
                <CaretDown size={12} />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner sideOffset={6} className="ts-profile-positioner">
                    <Menu.Popup className="teamspace ts-profile-popup">
                        <Menu.RadioGroup value={value} onValueChange={onChange}>
                            {taskStatuses.map((status) => (
                                <Menu.RadioItem
                                    key={status.value}
                                    value={status.value}
                                    closeOnClick
                                    className="ts-profile-menu-item"
                                >
                                    <span className="ts-status-dot" style={{ background: status.color }} />
                                    <span className="ts-workspace-name">{status.label}</span>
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
