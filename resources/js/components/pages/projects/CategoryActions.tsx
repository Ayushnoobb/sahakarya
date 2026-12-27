import { categoryHighlight, categoryIconHover, categoryTheme } from './categoryTheme';
import { Menu } from '@base-ui/react/menu';
import { Form } from '@inertiajs/react';
import { DotsThreeVertical, PencilSimple, Trash } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonDanger,
    deleteOption,
    errorText,
    iconButton,
    profileMenuItem,
    profilePopup,
    profilePositioner,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import CreateCategoryForm from './CreateCategoryForm';
import type { Category } from './taskTypes';

export default function CategoryActions({ category, base }: { category: Category; base: string }) {
    const [action, setAction] = useState<'edit' | 'delete' | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const path = `${base}/categories/${category.id}`;
    function close() {
        setAction(null);
        trigger.current?.focus();
    }
    return (
        <>
            <Menu.Root>
                <Menu.Trigger
                    ref={trigger}
                    className={cn(iconButton, categoryIconHover, '[.is-guest_&]:hidden!')}
                    aria-label={`Options for ${category.name}`}
                >
                    <DotsThreeVertical size={18} />
                </Menu.Trigger>
                <Menu.Portal>
                    <Menu.Positioner align="end" sideOffset={6} className={profilePositioner}>
                        <Menu.Popup className={cn('teamspace', profilePopup)} style={categoryTheme(category.color)}>
                            <Menu.Item
                                className={cn(profileMenuItem, categoryHighlight)}
                                onClick={() => setAction('edit')}
                            >
                                <PencilSimple size={17} />
                                Edit
                            </Menu.Item>
                            <Menu.Item
                                className={cn(profileMenuItem, deleteOption)}
                                onClick={() => setAction('delete')}
                            >
                                <Trash size={17} />
                                Delete
                            </Menu.Item>
                        </Menu.Popup>
                    </Menu.Positioner>
                </Menu.Portal>
            </Menu.Root>
            {action === 'edit' && <CreateCategoryForm action={path} category={category} onClose={close} />}
            {action === 'delete' && (
                <FormModal
                    id="delete-category"
                    title="Delete category"
                    description={`Delete “${category.name}”? Its tasks will move to Uncategorized.`}
                    onClose={close}
                >
                    <Form
                        action={path}
                        method="delete"
                        onSuccess={close}
                        className={cn(projectForm, projectFormInModal)}
                    >
                        {({ processing, errors }) => (
                            <>
                                {Object.values(errors).map((error, index) => (
                                    <p key={index} className={errorText} role="alert">
                                        {error}
                                    </p>
                                ))}
                                <div className={cn(projectFormActions, projectFormActionsInModal)}>
                                    <button type="submit" className={cn(button, buttonDanger)} disabled={processing}>
                                        {processing ? 'Deleting…' : 'Delete category'}
                                    </button>
                                    <button type="button" className={button} onClick={close} disabled={processing}>
                                        Cancel
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </FormModal>
            )}
        </>
    );
}
