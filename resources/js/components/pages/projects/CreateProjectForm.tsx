import { Form } from '@inertiajs/react';
import FormModal from '@/components/ui/FormModal';

export default function CreateProjectForm({
    teamId,
    teamName,
    onClose,
}: {
    teamId: number;
    teamName: string;
    onClose: () => void;
}) {
    return (
        <FormModal
            id="create-project"
            title="Create a project"
            description={`Shared with members of ${teamName}.`}
            onClose={onClose}
        >
            <Form action={`/teams/${teamId}/projects`} method="post" onSuccess={onClose} className="ts-project-form">
                {({ errors, processing }) => (
                    <>
                        <label className="ts-field">
                            <span>Project name</span>
                            <input
                                autoFocus
                                name="name"
                                required
                                maxLength={100}
                                placeholder="e.g. Website redesign"
                                aria-invalid={!!errors.name}
                                aria-describedby={errors.name ? 'project-name-error' : undefined}
                            />
                        </label>
                        {errors.name && (
                            <p className="ts-error" id="project-name-error" role="alert">
                                {errors.name}
                            </p>
                        )}
                        <label className="ts-field">
                            <span>
                                Description <span className="ts-optional">(optional)</span>
                            </span>
                            <textarea
                                name="description"
                                maxLength={2000}
                                rows={4}
                                placeholder="What is this project about?"
                                aria-invalid={!!errors.description}
                                aria-describedby={errors.description ? 'project-description-error' : undefined}
                            />
                        </label>
                        {errors.description && (
                            <p className="ts-error" id="project-description-error" role="alert">
                                {errors.description}
                            </p>
                        )}
                        <div className="ts-project-form-actions">
                            <button type="submit" className="ts-button ts-primary" disabled={processing}>
                                {processing ? 'Creating…' : 'Create project'}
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
