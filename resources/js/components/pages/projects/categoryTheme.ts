import type { CSSProperties } from 'react';

export function categoryTheme(color = '#64748B'): CSSProperties {
    return { '--category-color': color } as CSSProperties;
}
