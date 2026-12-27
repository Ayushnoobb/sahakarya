import { Buildings, User } from '@phosphor-icons/react';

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
        <fieldset className="sk-mode">
            <legend>I’m signing up as</legend>
            <div className="sk-mode-options">
                {modes.map((mode) => (
                    <label key={mode.value} className="sk-mode-option">
                        <input
                            type="radio"
                            name="workspace_mode"
                            value={mode.value}
                            checked={value === mode.value}
                            onChange={() => onChange(mode.value)}
                        />
                        <mode.icon size={20} weight="duotone" aria-hidden />
                        <strong>{mode.label}</strong>
                        <small>{mode.hint}</small>
                    </label>
                ))}
            </div>
            {error && (
                <span className="ts-error" role="alert">
                    {error}
                </span>
            )}
        </fieldset>
    );
}
