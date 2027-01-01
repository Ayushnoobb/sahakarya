import { router } from '@inertiajs/react';
import { Check, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { badge } from '@/components/pages/hr/HRForm';
import { AdminShell, limit, moduleLabels, price, type Plan } from '@/components/pages/platformadmin/admin';
import FormModal from '@/components/ui/FormModal';
import {
    button,
    buttonPrimary,
    caption,
    errorText,
    field,
    iconButton,
    projectForm,
    projectFormActions,
    projectFormActionsInModal,
    projectFormInModal,
} from '@/lib/ui';
import { cn } from '@/lib/utils';

const audiences = [
    { value: 'organization', label: 'Organizations', note: 'Covers every branch of an organization.' },
    {
        value: 'individual',
        label: 'Individual accounts',
        note: 'Covers the workspaces a person owns outside an organization.',
    },
] as const;
// Workspaces outside an organization have no HR, payroll, leads or expenses to include.
const individualModules = ['chat', 'calendar'];
const lines = (text: string) =>
    text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
const pair = 'grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[14px] max-[520px]:grid-cols-[minmax(0,1fr)]';
const tick = 'flex items-start gap-[10px] text-[13.5px] text-ink [&>input]:mt-[3px] [&>input]:size-[16px]';

export default function PlatformPlans({
    plans,
    accounts,
    modules,
}: {
    plans: Plan[];
    accounts: Record<string, number>;
    modules: string[];
}) {
    const [editing, setEditing] = useState<Plan | Plan['audience'] | null>(null);
    const [error, setError] = useState('');

    function remove(plan: Plan) {
        if (!window.confirm(`Delete the ${plan.name} plan?`)) return;
        router.delete(`/platform-admin/plans/${plan.id}`, {
            preserveScroll: true,
            onStart: () => setError(''),
            onError: (errors) => setError(Object.values(errors)[0] ?? 'That could not be deleted.'),
        });
    }

    return (
        <AdminShell title="Plans">
            <p className="mb-5 max-w-[75ch] text-sm text-ink-3">
                A plan decides which modules an account can open and how much it can hold. Accounts with no plan of
                their own, and accounts whose plan has ended, are on the default plan. Projects and tasks are part of
                every plan.
            </p>
            {error && (
                <p className={cn(errorText, 'mb-4')} role="alert">
                    {error}
                </p>
            )}
            {audiences.map((audience) => {
                const list = plans.filter((plan) => plan.audience === audience.value);
                return (
                    <section key={audience.value} className="mb-8">
                        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="text-[19px] font-[650]">{audience.label}</h2>
                                <p className={caption}>{audience.note}</p>
                            </div>
                            <button
                                type="button"
                                className={cn(button, buttonPrimary)}
                                onClick={() => setEditing(audience.value)}
                            >
                                <Plus size={16} />
                                Add plan
                            </button>
                        </div>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
                            {list.map((plan) => (
                                <article
                                    key={plan.id}
                                    className={cn(
                                        'flex flex-col rounded-[22px] border border-line bg-surface p-5 shadow-(--shadow-sm)',
                                        plan.is_default && 'border-brand',
                                        !plan.is_active && 'opacity-70',
                                    )}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="text-[17px] font-[650] [overflow-wrap:anywhere]">
                                                {plan.name}
                                            </h3>
                                            <p className="mt-1 flex flex-wrap gap-[6px]">
                                                {plan.is_default && <span className={badge('good')}>Default</span>}
                                                {!plan.is_active && <span className={badge('draft')}>Archived</span>}
                                                <span className={badge()}>
                                                    {accounts[plan.id] ?? 0}{' '}
                                                    {(accounts[plan.id] ?? 0) === 1 ? 'account' : 'accounts'}
                                                </span>
                                            </p>
                                        </div>
                                        <div className="flex shrink-0">
                                            <button
                                                type="button"
                                                className={iconButton}
                                                aria-label={`Edit ${plan.name}`}
                                                onClick={() => setEditing(plan)}
                                            >
                                                <PencilSimple size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className={cn(iconButton, 'hover:text-danger-ink')}
                                                aria-label={`Delete ${plan.name}`}
                                                onClick={() => remove(plan)}
                                            >
                                                <Trash size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="mt-3 text-[22px] font-[700] tracking-[-0.02em]">
                                        {price(plan, plan.price_monthly)}
                                        {plan.price_monthly > 0 && (
                                            <span className="text-[13px] font-normal text-ink-3"> / month</span>
                                        )}
                                    </p>
                                    {plan.price_yearly > 0 && (
                                        <p className={caption}>{price(plan, plan.price_yearly)} / year</p>
                                    )}
                                    {plan.description && (
                                        <p className="mt-2 text-[13.5px] text-ink-2">{plan.description}</p>
                                    )}
                                    <ul className="m-0 mt-4 flex list-none flex-col gap-[7px] p-0 text-[13.5px]">
                                        <Line>Projects and tasks</Line>
                                        {(plan.modules ?? []).map((key) => (
                                            <Line key={key}>{moduleLabels[key] ?? key}</Line>
                                        ))}
                                        {(plan.highlights ?? []).map((line) => (
                                            <Line key={line}>{line}</Line>
                                        ))}
                                    </ul>
                                    <dl className="m-0 mt-4 grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2 border-t border-line pt-3 text-[12px]">
                                        {[
                                            ['People', plan.max_members],
                                            [
                                                plan.audience === 'organization' ? 'Branches' : 'Workspaces',
                                                plan.max_workspaces,
                                            ],
                                            ['Projects', plan.max_projects],
                                        ].map(([label, value]) => (
                                            <div key={label}>
                                                <dt className="text-ink-3">{label}</dt>
                                                <dd className="m-0 font-[650] text-ink">{limit(value as number)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </article>
                            ))}
                        </div>
                    </section>
                );
            })}
            {editing && (
                <PlanForm
                    key={typeof editing === 'string' ? editing : editing.id}
                    plan={typeof editing === 'string' ? undefined : editing}
                    audience={typeof editing === 'string' ? editing : editing.audience}
                    modules={modules}
                    onClose={() => setEditing(null)}
                />
            )}
        </AdminShell>
    );
}

function Line({ children }: { children: string }) {
    return (
        <li className="flex items-start gap-2">
            <Check size={15} weight="bold" className="mt-[2px] shrink-0 text-green-ink" aria-hidden="true" />
            <span className="[overflow-wrap:anywhere]">{children}</span>
        </li>
    );
}

function PlanForm({
    plan,
    audience,
    modules,
    onClose,
}: {
    plan?: Plan;
    audience: Plan['audience'];
    modules: string[];
    onClose: () => void;
}) {
    const [values, setValues] = useState({
        name: plan?.name ?? '',
        description: plan?.description ?? '',
        currency: plan?.currency ?? 'NPR',
        price_monthly: plan?.price_monthly ?? 0,
        price_yearly: plan?.price_yearly ?? 0,
        max_members: plan?.max_members ?? 0,
        max_workspaces: plan?.max_workspaces ?? 0,
        max_projects: plan?.max_projects ?? 0,
        is_default: plan?.is_default ?? false,
        is_active: plan?.is_active ?? true,
    });
    const [chosen, setChosen] = useState<string[]>(plan?.modules ?? []);
    const [highlights, setHighlights] = useState((plan?.highlights ?? []).join('\n'));
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const offered = modules.filter((key) => audience === 'organization' || individualModules.includes(key));
    const set = (key: keyof typeof values, value: string | number | boolean) =>
        setValues((current) => ({ ...current, [key]: value }));
    const number = (
        key: 'price_monthly' | 'price_yearly' | 'max_members' | 'max_workspaces' | 'max_projects',
        label: string,
    ) => (
        <label className={field}>
            <span>{label}</span>
            <input
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={values[key] || ''}
                placeholder="0"
                onChange={(event) => set(key, Number(event.target.value) || 0)}
                aria-invalid={!!errors[key]}
            />
        </label>
    );

    function submit(event: FormEvent) {
        event.preventDefault();
        const data = { ...values, audience, modules: chosen, highlights: lines(highlights) };
        const visit = {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
            onError: setErrors,
            onSuccess: onClose,
        };
        if (plan) router.put(`/platform-admin/plans/${plan.id}`, data, visit);
        else router.post('/platform-admin/plans', data, visit);
    }

    return (
        <FormModal
            id={plan ? `edit-plan-${plan.id}` : 'create-plan'}
            wide
            title={plan ? `Edit ${plan.name}` : 'Add plan'}
            description={audience === 'organization' ? 'A plan for organizations.' : 'A plan for individual accounts.'}
            onClose={onClose}
        >
            <form className={cn(projectForm, projectFormInModal)} onSubmit={submit}>
                <div className={pair}>
                    <label className={field}>
                        <span>Plan name</span>
                        <input
                            value={values.name}
                            onChange={(event) => set('name', event.target.value)}
                            required
                            maxLength={80}
                            autoFocus
                            placeholder="e.g. Starter"
                            aria-invalid={!!errors.name}
                        />
                    </label>
                    <label className={field}>
                        <span>Currency</span>
                        <input
                            value={values.currency}
                            onChange={(event) => set('currency', event.target.value.toUpperCase())}
                            required
                            minLength={3}
                            maxLength={3}
                            aria-invalid={!!errors.currency}
                        />
                    </label>
                </div>
                <div className={pair}>
                    {number('price_monthly', 'Price per month (0 = free)')}
                    {number('price_yearly', 'Price per year (optional)')}
                </div>
                <label className={field}>
                    <span>Description</span>
                    <input
                        value={values.description}
                        onChange={(event) => set('description', event.target.value)}
                        maxLength={400}
                        placeholder="One line about who this plan is for"
                    />
                </label>
                <fieldset className="m-0 border-0 p-0">
                    <legend className="mb-2 text-[12.5px] font-semibold text-ink-2">Modules included</legend>
                    <div className={pair}>
                        <label className={cn(tick, 'opacity-70')}>
                            <input type="checkbox" checked disabled />
                            <span>Projects and tasks (always)</span>
                        </label>
                        {offered.map((key) => (
                            <label key={key} className={tick}>
                                <input
                                    type="checkbox"
                                    checked={chosen.includes(key)}
                                    onChange={(event) =>
                                        setChosen((current) =>
                                            event.target.checked
                                                ? [...current, key]
                                                : current.filter((item) => item !== key),
                                        )
                                    }
                                />
                                <span>{moduleLabels[key] ?? key}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[14px] max-[520px]:grid-cols-[minmax(0,1fr)]">
                    {number(
                        'max_members',
                        audience === 'organization' ? 'People (0 = unlimited)' : 'People per workspace',
                    )}
                    {number('max_workspaces', audience === 'organization' ? 'Branches' : 'Workspaces')}
                    {number('max_projects', 'Projects')}
                </div>
                <p className={caption}>Leave a limit at 0 for no limit.</p>
                <label className={field}>
                    <span>Other features to list (optional)</span>
                    <textarea
                        value={highlights}
                        onChange={(event) => setHighlights(event.target.value)}
                        rows={3}
                        placeholder={'One on each line\nPriority support\nOnboarding session'}
                    />
                    <span className={caption}>
                        Shown on the plan as extra bullet points. They do not switch anything on or off.
                    </span>
                </label>
                <div className={pair}>
                    <label className={tick}>
                        <input
                            type="checkbox"
                            checked={values.is_default}
                            onChange={(event) => set('is_default', event.target.checked)}
                        />
                        <span>
                            Default plan
                            <span className={caption}>New accounts, and accounts whose plan has ended, are on it.</span>
                        </span>
                    </label>
                    <label className={tick}>
                        <input
                            type="checkbox"
                            checked={values.is_active}
                            onChange={(event) => set('is_active', event.target.checked)}
                        />
                        <span>
                            Open for new accounts
                            <span className={caption}>
                                Untick to archive: accounts on it keep it, no one new can be put on it.
                            </span>
                        </span>
                    </label>
                </div>
                {Object.entries(errors).map(([key, message]) => (
                    <p className={errorText} role="alert" key={key}>
                        {message}
                    </p>
                ))}
                <div className={cn(projectFormActions, projectFormActionsInModal)}>
                    <button className={cn(button, buttonPrimary)} type="submit" disabled={busy}>
                        {busy ? 'Saving…' : plan ? 'Save plan' : 'Add plan'}
                    </button>
                    <button className={button} type="button" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                </div>
            </form>
        </FormModal>
    );
}
