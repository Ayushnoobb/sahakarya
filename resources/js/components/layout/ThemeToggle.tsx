import { Moon, Sun } from '@phosphor-icons/react';
import { useTheme } from '@/lib/theme';

export default function ThemeToggle() {
    const { dark, setTheme } = useTheme();
    return (
        <button
            type="button"
            className="sk-icon-action"
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={dark ? 'Light theme' : 'Dark theme'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
        >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
    );
}
