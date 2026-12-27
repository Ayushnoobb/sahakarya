import { hueStyle, initials } from '@/lib/people';

export default function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
    return (
        <span className={`sk-avatar sk-avatar-${size}`} style={hueStyle(name)} aria-hidden="true">
            {initials(name)}
        </span>
    );
}
