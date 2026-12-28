import FormModal from '@/components/ui/FormModal';
import { button, buttonPrimary, caption, errorText, iconButton } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { stageColors, type LeadStage, type LeadStep } from './leadTypes';

const input =
    'h-[38px] min-w-0 rounded-[10px] border border-line-strong bg-surface px-3 text-[13.5px] text-ink placeholder:text-ink-4 focus-visible:border-brand focus-visible:outline-0';

function ColorSelect({ name, value, label }: { name: string; value: string; label: string }) {
    return (
        <select
            name={name}
            defaultValue={value}
            aria-label={label}
            className={cn(input, 'h-[34px] w-[58px] px-2')}
            style={{ color: value }}
            onChange={(event) => (event.currentTarget.style.color = event.currentTarget.value)}
        >
            {stageColors.map((color) => (
                <option key={color} value={color} style={{ color }}>
                    ●
                </option>
            ))}
        </select>
    );
}

export default function StageSettings({
    base,
    stages,
    counts,
    onClose,
}: {
    base: string;
    stages: LeadStage[];
    counts: Map<number, number>;
    onClose: () => void;
}) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const visit = {
        preserveScroll: true,
        preserveState: true,
        onStart: () => {
            setBusy(true);
            setError('');
        },
        onError: (errors: Record<string, string>) => setError(Object.values(errors)[0] ?? 'That could not be saved.'),
        onFinish: () => setBusy(false),
    };

    function values(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    }

    function swap<T extends { id: number }>(items: T[], index: number, step: number) {
        const ids = items.map((item) => item.id);
        [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
        return { ids };
    }

    function confirmDelete(name: string, leads: number, landing?: string) {
        return window.confirm(
            leads
                ? `Delete “${name}”? Its ${leads} lead${leads === 1 ? '' : 's'} will move to “${landing}”.`
                : `Delete “${name}”?`,
        );
    }

    return (
        <FormModal
            id="lead-stages"
            wide
            title="Stages and steps"
            description="A stage is a phase such as Lead, Opportunity or Customer. Each stage has its own board, and its steps are the columns."
            onClose={onClose}
        >
            <div className="mt-5 flex flex-col gap-3">
                {error && (
                    <p className={errorText} role="alert">
                        {error}
                    </p>
                )}
                {stages.map((stage, index) => {
                    const steps = stage.steps ?? [];
                    const inStage = steps.reduce((total, step) => total + (counts.get(step.id) ?? 0), 0);
                    const stepPath = (step: LeadStep) => `${base}/lead-stages/${stage.id}/steps/${step.id}`;
                    return (
                        <section key={stage.id} className="rounded-[16px] border border-line bg-surface-2 p-[14px]">
                            <form
                                className="flex flex-wrap items-center gap-2"
                                onSubmit={(event) =>
                                    router.put(`${base}/lead-stages/${stage.id}`, values(event), visit)
                                }
                            >
                                <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-tint text-[12px] font-bold text-brand-ink">
                                    {index + 1}
                                </span>
                                <input
                                    name="name"
                                    defaultValue={stage.name}
                                    required
                                    maxLength={80}
                                    aria-label="Stage name"
                                    className={cn(input, 'flex-1 basis-[160px] font-semibold')}
                                />
                                <button type="submit" className={button} disabled={busy}>
                                    Rename
                                </button>
                                <span className="ml-auto flex items-center gap-1">
                                    <button
                                        type="button"
                                        className={iconButton}
                                        disabled={busy || index === 0}
                                        aria-label={`Move stage ${stage.name} earlier`}
                                        onClick={() =>
                                            router.put(`${base}/lead-stage-order`, swap(stages, index, -1), visit)
                                        }
                                    >
                                        <ArrowUp size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className={iconButton}
                                        disabled={busy || index === stages.length - 1}
                                        aria-label={`Move stage ${stage.name} later`}
                                        onClick={() =>
                                            router.put(`${base}/lead-stage-order`, swap(stages, index, 1), visit)
                                        }
                                    >
                                        <ArrowDown size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className={cn(iconButton, 'hover:text-danger-ink')}
                                        disabled={busy || stages.length === 1}
                                        aria-label={`Delete stage ${stage.name}`}
                                        onClick={() => {
                                            if (confirmDelete(stage.name, inStage, stages[index === 0 ? 1 : 0]?.name))
                                                router.delete(`${base}/lead-stages/${stage.id}`, visit);
                                        }}
                                    >
                                        <Trash size={16} />
                                    </button>
                                </span>
                            </form>
                            <h3 className="mt-3 mb-[6px] pl-[34px] text-[11px] font-semibold tracking-[0.06em] text-ink-3 uppercase">
                                Steps
                            </h3>
                            <ol className="m-0 flex list-none flex-col gap-[6px] p-0 pl-[34px]">
                                {steps.map((step, position) => (
                                    <li key={step.id}>
                                        <form
                                            className="flex items-center gap-2"
                                            onSubmit={(event) => router.put(stepPath(step), values(event), visit)}
                                        >
                                            <ColorSelect
                                                name="color"
                                                value={step.color}
                                                label={`Colour of ${step.name}`}
                                            />
                                            <input
                                                name="name"
                                                defaultValue={step.name}
                                                required
                                                maxLength={120}
                                                aria-label={`Step ${position + 1} of ${stage.name}`}
                                                className={cn(input, 'h-[34px] flex-1')}
                                            />
                                            <button
                                                type="submit"
                                                className={cn(button, 'min-h-[34px] px-3')}
                                                disabled={busy}
                                            >
                                                Save
                                            </button>
                                            <button
                                                type="button"
                                                className={iconButton}
                                                disabled={busy || position === 0}
                                                aria-label={`Move step ${step.name} earlier`}
                                                onClick={() =>
                                                    router.put(
                                                        `${base}/lead-stages/${stage.id}/step-order`,
                                                        swap(steps, position, -1),
                                                        visit,
                                                    )
                                                }
                                            >
                                                <ArrowUp size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                className={iconButton}
                                                disabled={busy || position === steps.length - 1}
                                                aria-label={`Move step ${step.name} later`}
                                                onClick={() =>
                                                    router.put(
                                                        `${base}/lead-stages/${stage.id}/step-order`,
                                                        swap(steps, position, 1),
                                                        visit,
                                                    )
                                                }
                                            >
                                                <ArrowDown size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                className={cn(iconButton, 'hover:text-danger-ink')}
                                                disabled={busy || steps.length === 1}
                                                aria-label={`Delete step ${step.name}`}
                                                onClick={() => {
                                                    const landing = steps[position === 0 ? 1 : 0]?.name;
                                                    if (confirmDelete(step.name, counts.get(step.id) ?? 0, landing))
                                                        router.delete(stepPath(step), visit);
                                                }}
                                            >
                                                <Trash size={15} />
                                            </button>
                                        </form>
                                    </li>
                                ))}
                            </ol>
                            <form
                                className="mt-2 flex items-center gap-2 pl-[34px]"
                                onSubmit={(event) => {
                                    const form = event.currentTarget;
                                    router.post(`${base}/lead-stages/${stage.id}/steps`, values(event), {
                                        ...visit,
                                        onSuccess: () => form.reset(),
                                    });
                                }}
                            >
                                <ColorSelect
                                    key={steps.length}
                                    name="color"
                                    value={stageColors[steps.length % stageColors.length]}
                                    label={`Colour of the new step in ${stage.name}`}
                                />
                                <input
                                    name="name"
                                    required
                                    maxLength={120}
                                    placeholder="Add a step…"
                                    aria-label={`New step for ${stage.name}`}
                                    className={cn(input, 'h-[34px] flex-1')}
                                />
                                <button type="submit" className={cn(button, 'min-h-[34px] px-3')} disabled={busy}>
                                    <Plus size={15} /> Add step
                                </button>
                            </form>
                        </section>
                    );
                })}
                <form
                    className="flex flex-wrap items-center gap-2 rounded-[16px] border border-dashed border-line-strong p-[14px]"
                    onSubmit={(event) => {
                        const form = event.currentTarget;
                        router.post(`${base}/lead-stages`, values(event), { ...visit, onSuccess: () => form.reset() });
                    }}
                >
                    <input
                        name="name"
                        required
                        maxLength={80}
                        placeholder="New stage name, e.g. Partner"
                        aria-label="New stage name"
                        className={cn(input, 'flex-1 basis-[180px]')}
                    />
                    <button type="submit" className={cn(button, buttonPrimary)} disabled={busy}>
                        <Plus size={16} /> Add stage
                    </button>
                </form>
                <p className={caption}>
                    A new stage starts with one step called “New”. Add more steps to shape its board.
                </p>
            </div>
        </FormModal>
    );
}
