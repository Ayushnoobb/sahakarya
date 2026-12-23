import { Dialog } from '@base-ui/react/dialog';
import { X } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';

export default function FormModal({
    id,
    title,
    description,
    onClose,
    children,
}: {
    id: string;
    title: string;
    description: string;
    onClose: () => void;
    children: ReactNode;
}) {
    const [returnFocus] = useState(() =>
        typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null),
    );
    return (
        <Dialog.Root
            defaultOpen
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className="ts-modal-backdrop" />
                <Dialog.Popup
                    id={id}
                    className="teamspace ts-form-modal"
                    finalFocus={() => returnFocus}
                    initialFocus={() => document.querySelector<HTMLElement>(`#${id} input:not([type=hidden])`)}
                >
                    <div className="ts-modal-heading">
                        <div>
                            <Dialog.Title>{title}</Dialog.Title>
                            <Dialog.Description>{description}</Dialog.Description>
                        </div>
                        <Dialog.Close className="ts-icon-button" aria-label={`Close ${title.toLowerCase()}`}>
                            <X size={20} />
                        </Dialog.Close>
                    </div>
                    {children}
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
