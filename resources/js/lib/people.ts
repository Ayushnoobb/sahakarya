import type { CSSProperties } from 'react';

const hues = [285, 250, 215, 185, 150, 75, 45, 20, 350, 320];

export function initials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return (
        parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0]?.slice(0, 2) ?? '?')
    ).toUpperCase();
}

export function hueStyle(seed: string): CSSProperties {
    let hash = 0;
    for (const character of seed) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
    return { '--h': hues[hash % hues.length] } as CSSProperties;
}
