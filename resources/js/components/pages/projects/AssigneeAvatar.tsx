import { useState } from 'react';
import { hueStyle, initials } from '@/lib/people';
import { avatar } from '@/lib/ui';
import { cn } from '@/lib/utils';

export default function AssigneeAvatar({
    name,
    photoUrl,
    className,
}: {
    name: string;
    photoUrl?: string | null;
    className?: string;
}) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    return (
        <span
            className={cn(avatar, 'ml-auto size-[26px] justify-center text-[10px] leading-none', className)}
            style={hueStyle(name)}
            title={name}
            role="img"
            aria-label={`Assigned to ${name}`}
        >
            {photoUrl && failedUrl !== photoUrl ? (
                <img
                    className="h-full w-full object-cover"
                    src={photoUrl}
                    alt=""
                    onError={() => setFailedUrl(photoUrl)}
                />
            ) : (
                initials(name)
            )}
        </span>
    );
}
