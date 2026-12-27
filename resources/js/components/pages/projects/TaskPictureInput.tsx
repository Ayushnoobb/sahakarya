import { useEffect, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';
import { caption, errorText, field } from '@/lib/ui';
import { cn } from '@/lib/utils';

export default function TaskPictureInput({ disabled }: { disabled: boolean }) {
    const input = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [error, setError] = useState('');
    useEffect(() => {
        const urls = files.map((file) => URL.createObjectURL(file));
        setPreviews(urls);
        return () => urls.forEach((url) => URL.revokeObjectURL(url));
    }, [files]);
    function update(next: File[]) {
        const transfer = new DataTransfer();
        next.forEach((file) => transfer.items.add(file));
        if (input.current) input.current.files = transfer.files;
        setFiles(next);
    }
    return (
        <div>
            <label className={field}>
                <span>
                    Pictures <span className="font-normal text-ink-3">(optional)</span>
                </span>
                <input
                    ref={input}
                    type="file"
                    name="pictures[]"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={disabled}
                    aria-describedby="picture-help"
                    onChange={(event) => {
                        const selected = Array.from(event.target.files ?? []);
                        if (
                            selected.length > 5 ||
                            selected.some(
                                (file) =>
                                    file.size > 5 * 1024 * 1024 ||
                                    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
                            )
                        ) {
                            setError('Choose up to 5 JPG, PNG or WebP images, 5 MB each.');
                            update(files);
                            return;
                        }
                        setError('');
                        update(selected);
                    }}
                />
            </label>
            <p className={cn(caption, 'mt-2')} id="picture-help">
                Up to 5 pictures · JPG, PNG or WebP · 5 MB each
            </p>
            {error && (
                <p className={errorText} role="alert">
                    {error}
                </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
                {files.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="relative">
                        <img
                            className="h-16 w-[72px] rounded-[8px] border border-line object-cover"
                            src={previews[index]}
                            alt={file.name}
                        />
                        <button
                            type="button"
                            className="absolute -top-1 -right-1 rounded-full border border-line-strong bg-surface p-[3px] text-ink-2"
                            disabled={disabled}
                            aria-label={`Remove ${file.name}`}
                            onClick={() => update(files.filter((_, i) => i !== index))}
                        >
                            <X size={14} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
