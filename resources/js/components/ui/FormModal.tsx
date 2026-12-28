import { Dialog } from '@base-ui/react/dialog';
import { X } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { iconButton, modalBackdrop, modalHeading } from '@/lib/ui';

export default function FormModal({
    id,
    title,
    description,
    onClose,
    children,
    wide = false,
}: {
    id: string;
    title: string;
    description: string;
    onClose: () => void;
    children: ReactNode;
    wide?: boolean;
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
                <Dialog.Backdrop className={modalBackdrop} />
                <Dialog.Popup
                    id={id}
                    className={`teamspace ts-form-modal fixed top-1/2 left-1/2 z-[45] ${wide ? 'w-[min(860px,calc(100vw-32px))]' : 'w-[min(520px,calc(100vw-32px))]'} max-h-[calc(100dvh-32px)] overflow-y-auto border border-line rounded-[20px] bg-surface p-[26px] shadow-(--shadow-lg) [transform:translate(-50%,-50%)] animate-[sk-modal_0.22s_var(--ease-out)]`}
                    finalFocus={() => returnFocus}
                    initialFocus={() => document.querySelector<HTMLElement>(`#${id} input:not([type=hidden])`)}
                >
                    <div className={modalHeading}>
                        <div>
                            <Dialog.Title>{title}</Dialog.Title>
                            <Dialog.Description>{description}</Dialog.Description>
                        </div>
                        <Dialog.Close className={iconButton} aria-label={`Close ${title.toLowerCase()}`}>
                            <X size={20} />
                        </Dialog.Close>
                    </div>
                    {children}
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
