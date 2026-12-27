import type { CSSProperties } from 'react';

export function categoryTheme(color = '#64748B'): CSSProperties {
    return { '--category-color': color } as CSSProperties;
}

// Tints mixed from the --category-color that categoryTheme() sets on the element or an ancestor.
export const categoryInk = 'text-[color-mix(in_srgb,var(--category-color)_55%,var(--ink))]';
export const categoryHighlight =
    'data-[highlighted]:bg-[color-mix(in_srgb,var(--category-color)_18%,var(--surface))] data-[highlighted]:text-[color-mix(in_srgb,var(--category-color)_55%,var(--ink))]';
export const categoryChecked =
    'data-[checked]:bg-[color-mix(in_srgb,var(--category-color)_18%,var(--surface))] data-[checked]:text-[color-mix(in_srgb,var(--category-color)_55%,var(--ink))]';
export const categoryBadge =
    'border-[color-mix(in_srgb,var(--category-color)_24%,var(--surface))] bg-[color-mix(in_srgb,var(--category-color)_12%,var(--surface))] text-[color-mix(in_srgb,var(--category-color)_55%,var(--ink))]';
export const categoryIconHover =
    'hover:bg-[color-mix(in_srgb,var(--category-color)_16%,var(--surface))] hover:text-[color-mix(in_srgb,var(--category-color)_55%,var(--ink))]';
