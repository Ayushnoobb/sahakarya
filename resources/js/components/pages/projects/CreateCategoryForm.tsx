import { Form } from '@inertiajs/react';
import type { Category } from './taskTypes';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonPrimary,
    errorText,
    field,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';

const colors = [
    { name: 'Gray', value: '#64748B' },
    { name: 'Indigo', value: '#6366F1' },
    { name: 'Purple', value: '#A855F7' },
    { name: 'Green', value: '#22C55E' },
    { name: 'Amber', value: '#F59E0B' },
    { name: 'Red', value: '#EF4444' },
];
export default function CreateCategoryForm({
    action,
    onClose,
    category,
}: {
    action: string;
    onClose: () => void;
    category?: Category;
}) {
    return (
        <FormModal
            id={category ? 'edit-category' : 'create-category'}
            title={category ? 'Edit category' : 'New category'}
            description={category ? 'Update this column’s name and color.' : "Create a column on this project's board."}
            onClose={onClose}
        >
            <Form
                action={action}
                method={category ? 'put' : 'post'}
                onSuccess={onClose}
                className={cn(projectForm, projectFormInModal)}
            >
                {({ errors, processing }) => (
                    <>
                        <label className={field}>
                            <span>Category name</span>
                            <input
                                name="name"
                                defaultValue={category?.name}
                                required
                                maxLength={80}
                                placeholder="e.g. Design"
                                aria-invalid={!!errors.name}
                                aria-describedby={errors.name ? 'category-name-error' : undefined}
                            />
                        </label>
                        {errors.name && (
                            <p className={errorText} id="category-name-error" role="alert">
                                {errors.name}
                            </p>
                        )}
                        <fieldset disabled={processing}>
                            <legend className="mb-3 text-[13px] font-[550]">Category color</legend>
                            <div className="flex gap-3">
                                {colors.map((color) => (
                                    <label
                                        key={color.value}
                                        title={color.name}
                                        className="relative block h-8 w-8 cursor-pointer"
                                    >
                                        <input
                                            className="peer absolute inset-0 cursor-pointer opacity-0"
                                            type="radio"
                                            name="color"
                                            value={color.value}
                                            defaultChecked={color.value === (category?.color ?? '#6366F1')}
                                            aria-label={color.name}
                                        />
                                        <span
                                            className="pointer-events-none block h-8 w-8 rounded-[50%] peer-checked:outline-2 peer-checked:outline-offset-[3px] peer-checked:outline-ink peer-checked:after:grid peer-checked:after:h-full peer-checked:after:place-items-center peer-checked:after:text-[18px] peer-checked:after:text-on-brand peer-checked:after:content-['✓'] peer-checked:after:[text-shadow:0_1px_2px_#0f172a80] peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brand peer-checked:peer-focus-visible:outline-ink"
                                            style={{ background: color.value }}
                                        />
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        {errors.color && (
                            <p className={errorText} role="alert">
                                {errors.color}
                            </p>
                        )}
                        <div className={cn(projectFormActions, projectFormActionsInModal)}>
                            <button type="submit" className={cn(button, buttonPrimary)} disabled={processing}>
                                {processing ? 'Saving…' : category ? 'Save changes' : 'Create category'}
                            </button>
                            <button type="button" className={button} onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
