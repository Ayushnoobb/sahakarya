import { Form } from '@inertiajs/react';
import type { Category } from './taskTypes';
import FormModal from '@/components/ui/FormModal';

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
            <Form action={action} method={category ? 'put' : 'post'} onSuccess={onClose} className="ts-project-form">
                {({ errors, processing }) => (
                    <>
                        <label className="ts-field">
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
                            <p className="ts-error" id="category-name-error" role="alert">
                                {errors.name}
                            </p>
                        )}
                        <fieldset className="ts-category-colors" disabled={processing}>
                            <legend>Category color</legend>
                            <div>
                                {colors.map((color) => (
                                    <label key={color.value} title={color.name}>
                                        <input
                                            type="radio"
                                            name="color"
                                            value={color.value}
                                            defaultChecked={color.value === (category?.color ?? '#6366F1')}
                                            aria-label={color.name}
                                        />
                                        <span style={{ background: color.value }} />
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        {errors.color && (
                            <p className="ts-error" role="alert">
                                {errors.color}
                            </p>
                        )}
                        <div className="ts-project-form-actions">
                            <button type="submit" className="ts-button ts-primary" disabled={processing}>
                                {processing ? 'Saving…' : category ? 'Save changes' : 'Create category'}
                            </button>
                            <button type="button" className="ts-button" onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
