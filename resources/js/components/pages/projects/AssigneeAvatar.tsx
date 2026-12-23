import { useState } from 'react';

export default function AssigneeAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const initials = (
        parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0]?.slice(0, 2) ?? '?')
    ).toUpperCase();
    return (
        <span className="ts-task-assignee" title={name} role="img" aria-label={`Assigned to ${name}`}>
            {photoUrl && failedUrl !== photoUrl ? (
                <img src={photoUrl} alt="" onError={() => setFailedUrl(photoUrl)} />
            ) : (
                initials
            )}
        </span>
    );
}
