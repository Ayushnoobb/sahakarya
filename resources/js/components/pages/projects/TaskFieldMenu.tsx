import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check } from '@phosphor-icons/react';

export default function TaskFieldMenu({
    label,
    name,
    value,
    options,
    onChange,
    disabled,
}: {
    label: string;
    name: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
    disabled: boolean;
}) {
    return (
        <div className="ts-field">
            <span>{label}</span>
            <input type="hidden" name={name} value={value} />
            <Menu.Root>
                <Menu.Trigger className="ts-task-field-trigger" aria-label={label} disabled={disabled}>
                    {options.find((option) => option.value === value)?.label}
                    <CaretDown size={14} />
                </Menu.Trigger>
                <Menu.Portal>
                    <Menu.Positioner className="ts-profile-positioner" sideOffset={6}>
                        <Menu.Popup className="teamspace ts-profile-popup ts-category-popup">
                            <Menu.RadioGroup value={value} onValueChange={onChange}>
                                {options.map((option) => (
                                    <Menu.RadioItem
                                        key={option.value}
                                        value={option.value}
                                        closeOnClick
                                        className="ts-profile-menu-item"
                                    >
                                        <span className="ts-workspace-name">{option.label}</span>
                                        <Menu.RadioItemIndicator>
                                            <Check size={16} />
                                        </Menu.RadioItemIndicator>
                                    </Menu.RadioItem>
                                ))}
                            </Menu.RadioGroup>
                        </Menu.Popup>
                    </Menu.Positioner>
                </Menu.Portal>
            </Menu.Root>
        </div>
    );
}
