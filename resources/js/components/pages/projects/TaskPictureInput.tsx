import { useEffect, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';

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
        <div className="ts-picture-field">
            <label className="ts-field">
                <span>
                    Pictures <span className="ts-optional">(optional)</span>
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
            <p className="ts-caption" id="picture-help">
                Up to 5 pictures · JPG, PNG or WebP · 5 MB each
            </p>
            {error && (
                <p className="ts-error" role="alert">
                    {error}
                </p>
            )}
            <div className="ts-picture-previews">
                {files.map((file, index) => (
                    <div key={`${file.name}-${index}`}>
                        <img src={previews[index]} alt={file.name} />
                        <button
                            type="button"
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
