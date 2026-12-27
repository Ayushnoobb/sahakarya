import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check } from '@phosphor-icons/react';
import { field, profileMenuItem, profilePopup, profilePositioner, workspaceName } from '@/lib/ui';
import { cn } from '@/lib/utils';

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
        <div className={field}>
            <span>{label}</span>
            <input type="hidden" name={name} value={value} />
            <Menu.Root>
                <Menu.Trigger
                    className="flex h-[42px] items-center justify-between gap-2 rounded-[10px] border border-line-strong bg-surface px-3 py-[10px] text-left text-ink shadow-(--shadow-sm) transition-[border-color,box-shadow] duration-150 ease-[ease] hover:border-ink-4 focus-visible:border-brand focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)]"
                    aria-label={label}
                    disabled={disabled}
                >
                    {options.find((option) => option.value === value)?.label}
                    <CaretDown size={14} />
                </Menu.Trigger>
                <Menu.Portal>
                    <Menu.Positioner className={profilePositioner} sideOffset={6}>
                        <Menu.Popup className={cn('teamspace', profilePopup, 'max-h-[320px] overflow-y-auto')}>
                            <Menu.RadioGroup value={value} onValueChange={onChange}>
                                {options.map((option) => (
                                    <Menu.RadioItem
                                        key={option.value}
                                        value={option.value}
                                        closeOnClick
                                        className={profileMenuItem}
                                    >
                                        <span className={workspaceName}>{option.label}</span>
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
