import { Buildings, User } from '@phosphor-icons/react';
import { errorText } from '@/lib/ui';
import { cn } from '@/lib/utils';

const modes = [
    { value: 'individual', label: 'Individual', hint: 'My own work, or a team I was invited to', icon: User },
    { value: 'organization', label: 'Organization', hint: 'A company with branches and HR', icon: Buildings },
] as const;

export default function WorkspaceModeField({
    value,
    error,
    onChange,
}: {
    value: string;
    error?: string;
    onChange: (value: string) => void;
}) {
    return (
        <fieldset className="flex flex-col gap-[19px] m-0 p-0 border-0">
            <legend className="mb-2 p-0 text-[12px] font-[550]">I’m signing up as</legend>
            <div className="grid grid-cols-[1fr_1fr] gap-[10px]">
                {modes.map((mode) => (
                    <label
                        key={mode.value}
                        className="relative grid gap-[3px] py-3 px-[13px] border border-line-strong rounded-[11px] text-ink-3 cursor-pointer transition-[border-color,background] duration-150 ease-[ease] hover:border-ink-4 has-[input:checked]:border-brand has-[input:checked]:bg-[color-mix(in_srgb,var(--brand)_7%,transparent)] has-[input:checked]:text-brand-ink has-[input:checked]:shadow-[0_0_0_1px_var(--brand)] has-[input:focus-visible]:outline-[3px] has-[input:focus-visible]:outline-[#6366f140]"
                    >
                        <input
                            className="absolute opacity-0"
                            type="radio"
                            name="workspace_mode"
                            value={mode.value}
                            checked={value === mode.value}
                            onChange={() => onChange(mode.value)}
                        />
                        <mode.icon size={20} weight="duotone" aria-hidden />
                        <strong className="mt-1 text-ink text-[13.5px] font-[650]">{mode.label}</strong>
                        <small className="text-[11.5px] leading-[1.4]">{mode.hint}</small>
                    </label>
                ))}
            </div>
            {error && (
                <span className={cn(errorText, 'm-0')} role="alert">
                    {error}
                </span>
            )}
        </fieldset>
    );
}
