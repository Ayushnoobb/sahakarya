import { useState } from 'react';
import { hueStyle, initials } from '@/lib/people';

export default function AssigneeAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    return (
        <span
            className="ts-task-assignee sk-avatar"
            style={hueStyle(name)}
            title={name}
            role="img"
            aria-label={`Assigned to ${name}`}
        >
            {photoUrl && failedUrl !== photoUrl ? (
                <img src={photoUrl} alt="" onError={() => setFailedUrl(photoUrl)} />
            ) : (
                initials(name)
            )}
        </span>
    );
}
