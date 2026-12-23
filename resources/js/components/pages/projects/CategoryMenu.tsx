import { categoryTheme } from './categoryTheme';
import { Menu } from '@base-ui/react/menu';
import { CaretDown, Check } from '@phosphor-icons/react';
import type { Category } from './taskTypes';

export default function CategoryMenu({
    categories,
    value,
    onChange,
    disabled,
    label = 'Category',
}: {
    categories: Category[];
    value: number | null;
    onChange: (id: number | null) => void;
    disabled?: boolean;
    label?: string;
}) {
    return (
        <Menu.Root>
            <Menu.Trigger
                className="ts-task-status ts-category-badge"
                style={categoryTheme(categories.find((item) => item.id === value)?.color)}
                disabled={disabled}
                aria-label={label}
            >
                <span
                    className="ts-status-dot"
                    style={{ background: categories.find((item) => item.id === value)?.color ?? '#64748B' }}
                />
                {categories.find((item) => item.id === value)?.name ?? 'Uncategorized'}
                <CaretDown size={12} />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner sideOffset={6} className="ts-profile-positioner">
                    <Menu.Popup className="teamspace ts-profile-popup ts-category-popup">
                        <Menu.RadioGroup value={value ?? 0} onValueChange={(id: number) => onChange(id || null)}>
                            {[{ id: 0, name: 'Uncategorized', color: '#64748B' }, ...categories].map((item) => (
                                <Menu.RadioItem
                                    key={item.id}
                                    value={item.id}
                                    closeOnClick
                                    className="ts-profile-menu-item ts-category-menu-option"
                                    style={categoryTheme(item.color)}
                                >
                                    <span className="ts-status-dot" style={{ background: item.color }} />
                                    <span className="ts-workspace-name">{item.name}</span>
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
