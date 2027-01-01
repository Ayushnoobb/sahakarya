import { NepalDateInput } from '@/components/pages/hr/NepalDateInput';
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
import { Form } from '@inertiajs/react';
import LeadFieldInput from './LeadFieldInput';
import { fieldKey, leadSources, type Lead, type LeadField, type LeadStage, type Member } from './leadTypes';

const pair =
    'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-[14px] max-[480px]:grid-cols-[minmax(0,1fr)]';
const optional = <span className="font-normal text-ink-3">(optional)</span>;

export default function LeadForm({
    base,
    stages,
    members,
    fields,
    lead,
    initialStep,
    onClose,
}: {
    base: string;
    stages: LeadStage[];
    members: Member[];
    fields: LeadField[];
    lead?: Lead;
    initialStep?: number;
    onClose: () => void;
}) {
    return (
        <FormModal
            id={lead ? `edit-lead-${lead.id}` : 'create-lead'}
            wide
            title={lead ? 'Edit lead' : 'New lead'}
            description={lead ? `Update ${lead.name}.` : 'Add someone who might become a customer.'}
            onClose={onClose}
        >
            <Form
                action={lead ? `${base}/leads/${lead.id}` : `${base}/leads`}
                method={lead ? 'put' : 'post'}
                onSuccess={onClose}
                className={cn(projectForm, projectFormInModal)}
            >
                {({ processing, errors }) => (
                    <>
                        <div className={pair}>
                            <label className={field}>
                                <span>Contact name</span>
                                <input
                                    name="name"
                                    defaultValue={lead?.name}
                                    required
                                    maxLength={120}
                                    placeholder="Who are you talking to?"
                                    aria-invalid={!!errors.name}
                                />
                            </label>
                            <label className={field}>
                                <span>Company {optional}</span>
                                <input name="company" defaultValue={lead?.company} maxLength={120} />
                            </label>
                        </div>
                        <div className={pair}>
                            <label className={field}>
                                <span>Email {optional}</span>
                                <input
                                    name="email"
                                    type="email"
                                    defaultValue={lead?.email}
                                    maxLength={255}
                                    aria-invalid={!!errors.email}
                                />
                            </label>
                            <label className={field}>
                                <span>Phone {optional}</span>
                                <input name="phone" type="tel" defaultValue={lead?.phone} maxLength={40} />
                            </label>
                        </div>
                        <div className={pair}>
                            <label className={field}>
                                <span>Deal value {optional}</span>
                                <input
                                    name="value"
                                    type="number"
                                    min={0}
                                    step={1}
                                    inputMode="numeric"
                                    defaultValue={lead?.value || ''}
                                    placeholder="0"
                                    aria-invalid={!!errors.value}
                                />
                            </label>
                            <label className={field}>
                                <span>Source {optional}</span>
                                <input
                                    name="source"
                                    list="lead-sources"
                                    defaultValue={lead?.source}
                                    maxLength={60}
                                    placeholder="Where did they come from?"
                                />
                                <datalist id="lead-sources">
                                    {leadSources.map((source) => (
                                        <option key={source} value={source} />
                                    ))}
                                </datalist>
                            </label>
                        </div>
                        <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] items-start gap-[14px] max-[620px]:grid-cols-[minmax(0,1fr)]">
                            <label className={field}>
                                <span>Stage and step</span>
                                <select
                                    name="lead_step_id"
                                    defaultValue={lead?.lead_step_id ?? initialStep ?? stages[0]?.steps?.[0]?.id}
                                >
                                    {stages.map((stage) => (
                                        <optgroup key={stage.id} label={stage.name}>
                                            {(stage.steps ?? []).map((step) => (
                                                <option key={step.id} value={step.id}>
                                                    {step.name}
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}
                                </select>
                            </label>
                            <label className={field}>
                                <span>Owner</span>
                                <select name="owner_id" defaultValue={lead?.owner_id ?? ''}>
                                    <option value="">No owner</option>
                                    {members.map((member) => (
                                        <option key={member.id} value={member.id}>
                                            {member.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className={field}>
                                <span>Priority</span>
                                <select name="priority" defaultValue={lead?.priority ?? 'medium'}>
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                            </label>
                        </div>
                        <div className={pair}>
                            <NepalDateInput
                                label="Next follow-up (optional)"
                                name="next_follow_up"
                                defaultValue={lead?.next_follow_up ?? ''}
                                disabled={processing}
                                invalid={!!errors.next_follow_up}
                            />
                            <NepalDateInput
                                label="Expected close (optional)"
                                name="expected_close"
                                defaultValue={lead?.expected_close ?? ''}
                                disabled={processing}
                                invalid={!!errors.expected_close}
                            />
                        </div>
                        {fields.length > 0 && (
                            <div className={pair}>
                                {fields.map((item) => (
                                    <LeadFieldInput
                                        key={item.id}
                                        field={item}
                                        value={lead?.fields?.[fieldKey(item)] ?? ''}
                                        disabled={processing}
                                        invalid={!!errors[`fields.${fieldKey(item)}`]}
                                    />
                                ))}
                            </div>
                        )}
                        <label className={field}>
                            <span>Notes {optional}</span>
                            <textarea
                                name="notes"
                                defaultValue={lead?.notes}
                                rows={3}
                                maxLength={4000}
                                placeholder="What do they need? Anything worth remembering."
                            />
                        </label>
                        {Object.entries(errors).map(([key, message]) => (
                            <p className={errorText} role="alert" key={key}>
                                {message}
                            </p>
                        ))}
                        <div className={cn(projectFormActions, projectFormActionsInModal)}>
                            <button className={cn(button, buttonPrimary)} type="submit" disabled={processing}>
                                {processing ? 'Saving…' : lead ? 'Save changes' : 'Add lead'}
                            </button>
                            <button className={button} type="button" onClick={onClose} disabled={processing}>
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </FormModal>
    );
}
