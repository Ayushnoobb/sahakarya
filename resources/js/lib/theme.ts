import { useSyncExternalStore } from 'react';

export type ThemeChoice = 'light' | 'dark' | 'system';
const storageKey = 'sahakarya-theme';
const listeners = new Set<() => void>();

function stored(): ThemeChoice {
    try {
        const value = localStorage.getItem(storageKey);
        return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
        return 'system';
    }
}

function apply(choice: ThemeChoice) {
    const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export function setTheme(choice: ThemeChoice) {
    try {
        if (choice === 'system') localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, choice);
    } catch {
        // Private browsing can refuse storage; the choice still applies to this visit.
    }
    apply(choice);
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    const system = matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
        apply(stored());
        listener();
    };
    system.addEventListener('change', onSystemChange);
    return () => {
        listeners.delete(listener);
        system.removeEventListener('change', onSystemChange);
    };
}

export function useTheme() {
    const choice = useSyncExternalStore<ThemeChoice>(subscribe, stored, () => 'system');
    const dark = useSyncExternalStore(
        subscribe,
        () => document.documentElement.dataset.theme === 'dark',
        () => false,
    );
    return { choice, dark, setTheme };
}
