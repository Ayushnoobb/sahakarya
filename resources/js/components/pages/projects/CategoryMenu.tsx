import { profileMenuItem, profilePopup, profilePositioner, statusDot, workspaceName } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { categoryBadge, categoryChecked, categoryHighlight, categoryTheme } from './categoryTheme';
import { statusCaret, statusTrigger } from './TaskStatusMenu';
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
                className={cn(
                    statusTrigger,
                    categoryBadge,
                    'hover:bg-[color-mix(in_srgb,var(--category-color)_18%,var(--surface))]',
                )}
                style={categoryTheme(categories.find((item) => item.id === value)?.color)}
                disabled={disabled}
                aria-label={label}
            >
                <span
                    className={statusDot}
                    style={{ background: categories.find((item) => item.id === value)?.color ?? '#64748B' }}
                />
                {categories.find((item) => item.id === value)?.name ?? 'Uncategorized'}
                <CaretDown size={12} className={statusCaret} />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner sideOffset={6} className={profilePositioner}>
                    <Menu.Popup className={cn('teamspace', profilePopup, 'max-h-[320px] overflow-y-auto')}>
                        <Menu.RadioGroup value={value ?? 0} onValueChange={(id: number) => onChange(id || null)}>
                            {[{ id: 0, name: 'Uncategorized', color: '#64748B' }, ...categories].map((item) => (
                                <Menu.RadioItem
                                    key={item.id}
                                    value={item.id}
                                    closeOnClick
                                    className={cn(profileMenuItem, categoryHighlight, categoryChecked)}
                                    style={categoryTheme(item.color)}
                                >
                                    <span className={statusDot} style={{ background: item.color }} />
                                    <span className={workspaceName}>{item.name}</span>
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
