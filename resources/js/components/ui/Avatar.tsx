import { hueStyle, initials } from '@/lib/people';
import { avatar } from '@/lib/ui';
import { cn } from '@/lib/utils';

const sizes = {
    sm: 'w-[26px] h-[26px] text-[10px] leading-none',
    md: '',
    lg: 'w-[42px] h-[42px] text-[14px] leading-none',
    xl: 'w-[84px] h-[84px] text-[28px] leading-none shadow-[0_0_0_5px_var(--surface)]',
};

export default function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
    return (
        <span className={cn('sk-avatar', avatar, sizes[size])} style={hueStyle(name)} aria-hidden="true">
            {initials(name)}
        </span>
    );
}
