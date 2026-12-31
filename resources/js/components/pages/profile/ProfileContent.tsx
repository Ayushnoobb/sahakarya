import { Form, router, usePage } from '@inertiajs/react';
import { Check, Crown, Desktop, Moon, PencilSimple, Sun } from '@phosphor-icons/react';
import { useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import { hueStyle } from '@/lib/people';
import {
    button,
    buttonPrimary,
    caption,
    errorText,
    field,
    panel,
    panelEmpty,
    panelHeading,
    projectFormActions,
    role,
    roleOwner,
    teamInitial,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { useTheme, type ThemeChoice } from '@/lib/theme';
import type { TeamPageProps } from '@/types/teams';

export type ProfileProps = { teamId?: number };

// Miniature of the app in each theme: the frame, then its sidebar, accent bar and content block.
const lightBlock = 'bg-white shadow-[0_0_0_1px_#e5e7f0]';
const darkBlock = 'bg-[#1a1e30] shadow-[0_0_0_1px_#232840]';
const accent = 'bg-[linear-gradient(115deg,#06b6d4,#6d3df5_60%,#f97316)]';
const themes: { value: ThemeChoice; label: string; icon: typeof Sun; preview: [string, string, string, string] }[] = [
    {
        value: 'light',
        label: 'Light',
        icon: Sun,
        preview: ['bg-[#f6f6fb]', 'bg-[#e9ebf4] shadow-[0_0_0_1px_#e5e7f0]', accent, lightBlock],
    },
    {
        value: 'dark',
        label: 'Dark',
        icon: Moon,
        preview: ['bg-[#0b0d17]', darkBlock, cn(accent, 'shadow-[0_0_0_1px_#232840]'), darkBlock],
    },
    {
        value: 'system',
        label: 'System',
        icon: Desktop,
        preview: [
            'bg-[linear-gradient(90deg,#f6f6fb_50%,#0b0d17_50%)]',
            'bg-[#e9ebf4] shadow-[0_0_0_1px_#e5e7f0]',
            accent,
            darkBlock,
        ],
    },
];

const fact =
    'min-w-0 py-4 px-[26px] border-line [div+&]:border-l max-[860px]:[div+&]:border-t max-[860px]:[div+&]:border-l-0';
const factTerm = 'text-ink-3 text-[12px]';
const factValue = 'mt-[3px] text-[14.5px] font-semibold [overflow-wrap:anywhere]';

export default function ProfileContent({ teamId }: ProfileProps) {
    const { auth, teams = [] } = usePage<TeamPageProps>().props;
    const { choice, setTheme } = useTheme();
    const [editing, setEditing] = useState(false);
    if (!auth) return null;
    return (
        <div className="grid gap-[14px] max-w-[760px]">
            <section
                className="overflow-hidden border border-line rounded-[24px] bg-surface shadow-(--shadow-sm)"
                aria-label="Account details"
            >
                <div
                    className="h-[120px] bg-[#2b2670] bg-[radial-gradient(40%_140%_at_12%_0%,#06b6d4cc,transparent_70%),radial-gradient(45%_150%_at_55%_110%,#6d3df5d9,transparent_70%),radial-gradient(40%_140%_at_96%_0%,#f97316cc,transparent_70%)]"
                    aria-hidden="true"
                />
                <div className="flex flex-wrap items-start gap-[18px] pt-4 px-[26px] pb-[22px] [&>.sk-avatar]:-mt-[58px]">
                    <Avatar name={auth.name} size="xl" />
                    <div className="flex-1 min-w-[180px]">
                        <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                            {auth.name}
                        </h1>
                        <p className="mt-1 text-ink-3 [overflow-wrap:anywhere]">{auth.email}</p>
                    </div>
                    {!editing && (
                        <button type="button" className={cn(button, 'mt-[6px]')} onClick={() => setEditing(true)}>
                            <PencilSimple size={15} />
                            Edit name
                        </button>
                    )}
                </div>
                {editing && (
                    <Form
                        action="/profile"
                        method="put"
                        className="grid gap-3 max-w-[420px] pt-0 px-[26px] pb-6"
                        options={{ preserveScroll: true }}
                        onSuccess={() => setEditing(false)}
                    >
                        {({ errors, processing }) => (
                            <>
                                <label className={field}>
                                    <span>Full name</span>
                                    <input
                                        autoFocus
                                        name="name"
                                        defaultValue={auth.name}
                                        required
                                        maxLength={255}
                                        autoComplete="name"
                                        aria-invalid={!!errors.name}
                                        aria-describedby={errors.name ? 'profile-name-error' : undefined}
                                    />
                                </label>
                                {errors.name && (
                                    <p id="profile-name-error" role="alert" className={errorText}>
                                        {errors.name}
                                    </p>
                                )}
                                <div className={cn(projectFormActions, 'mt-1')}>
                                    <button type="submit" className={cn(button, buttonPrimary)} disabled={processing}>
                                        {processing ? 'Saving…' : 'Save name'}
                                    </button>
                                    <button
                                        type="button"
                                        className={button}
                                        disabled={processing}
                                        onClick={() => setEditing(false)}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
                <dl className="grid grid-cols-[2fr_1fr_1fr] border-t border-line max-[860px]:grid-cols-[1fr]">
                    <div className={fact}>
                        <dt className={factTerm}>Email address</dt>
                        <dd className={factValue}>{auth.email}</dd>
                    </div>
                    <div className={fact}>
                        <dt className={factTerm}>Teams</dt>
                        <dd className={factValue}>{teams.length}</dd>
                    </div>
                    <div className={fact}>
                        <dt className={factTerm}>Teams you own</dt>
                        <dd className={factValue}>{teams.filter((team) => team.owner_id === auth.id).length}</dd>
                    </div>
                </dl>
            </section>

            <section className={panel} aria-labelledby="password-heading">
                <header className={panelHeading}>
                    <h2 id="password-heading">Change password</h2>
                    <span className={caption}>Use a strong password</span>
                </header>
                <Form action="/profile/password" method="put" className="grid max-w-[520px] gap-3" options={{ preserveScroll: true }}>
                    {({ errors, processing }) => (
                        <>
                            <label className={field}>
                                <span>Current password</span>
                                <input name="current_password" type="password" autoComplete="current-password" required />
                            </label>
                            {errors.current_password && <p className={errorText} role="alert">{errors.current_password}</p>}
                            <label className={field}>
                                <span>New password</span>
                                <input name="password" type="password" autoComplete="new-password" required />
                            </label>
                            {errors.password && <p className={errorText} role="alert">{errors.password}</p>}
                            <label className={field}>
                                <span>Confirm new password</span>
                                <input name="password_confirmation" type="password" autoComplete="new-password" required />
                            </label>
                            <div className={cn(projectFormActions, 'mt-1')}>
                                <button type="submit" className={cn(button, buttonPrimary)} disabled={processing}>
                                    {processing ? 'Updating…' : 'Update password'}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </section>

            <section className={panel} aria-labelledby="appearance-heading">
                <header className={panelHeading}>
                    <h2 id="appearance-heading">Appearance</h2>
                    <span className={caption}>Saved on this device</span>
                </header>
                <div
                    className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-3 pb-2 max-[520px]:grid-cols-[1fr]"
                    role="radiogroup"
                    aria-label="Theme"
                >
                    {themes.map((theme) => (
                        <button
                            type="button"
                            key={theme.value}
                            role="radio"
                            aria-checked={choice === theme.value}
                            className="p-2 border-[1.5px] border-line rounded-[14px] text-left transition-[border-color] duration-150 ease-[ease] [&:hover:not([aria-checked='true'])]:border-ink-4 aria-checked:border-brand aria-checked:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand)_18%,transparent)]"
                            onClick={() => setTheme(theme.value)}
                        >
                            <span
                                className={cn(
                                    'grid grid-cols-[26%_1fr] grid-rows-[1fr_1fr] gap-[5px] h-[74px] p-2 rounded-[9px]',
                                    theme.preview[0],
                                )}
                                aria-hidden="true"
                            >
                                <span className={cn('[grid-row:1/-1] rounded-[5px]', theme.preview[1])} />
                                <span className={cn('rounded-[5px]', theme.preview[2])} />
                                <span className={cn('rounded-[5px]', theme.preview[3])} />
                            </span>
                            <span className="flex items-center gap-[7px] pt-[9px] px-1 pb-[3px] text-[13px] font-semibold">
                                <theme.icon size={15} />
                                {theme.label}
                                {choice === theme.value && (
                                    <Check size={14} weight="bold" className="ml-auto text-brand" />
                                )}
                            </span>
                        </button>
                    ))}
                </div>
            </section>

            <section className={panel} aria-labelledby="email-heading">
                <header className={panelHeading}>
                    <h2 id="email-heading">Email preferences</h2>
                    <span className={caption}>Sent to {auth.email}</span>
                </header>
                <label className="flex items-center justify-between gap-5 pt-[6px] px-0 pb-[14px] cursor-pointer">
                    <span className="grid gap-[3px]">
                        <strong className="text-[14px] font-semibold">Digest emails</strong>
                        <small className="text-ink-3 text-[13px]">
                            A daily note about unread messages and a Monday summary of your tasks.
                        </small>
                    </span>
                    <input
                        className="relative shrink-0 w-[44px] h-[26px] rounded-full bg-surface-3 appearance-none cursor-pointer transition-[background] duration-200 ease-[ease] checked:bg-green after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow-[0_1px_3px_#0000004d] after:transition-[transform] after:duration-200 after:ease-[var(--ease-out)] checked:after:[transform:translateX(18px)]"
                        type="checkbox"
                        role="switch"
                        checked={auth.digest_emails}
                        onChange={(event) =>
                            router.put(
                                '/profile/email-preferences',
                                { digests: event.currentTarget.checked },
                                { preserveScroll: true },
                            )
                        }
                    />
                </label>
                <p className="pt-3 border-t border-line text-ink-4 text-[12.5px]">
                    Invitations, assignments, leave decisions, roster changes and payslip notices are always sent.
                </p>
            </section>

            <section className={panel} aria-labelledby="teams-heading">
                <header className={panelHeading}>
                    <h2 id="teams-heading">Your teams</h2>
                    <span className={caption}>One account, every workspace</span>
                </header>
                {teams.length ? (
                    <ul className="m-0 p-0 list-none">
                        {teams.map((team) => (
                            <li
                                key={team.id}
                                className="flex items-center gap-3 py-[10px] px-0 border-line [li+&]:border-t"
                            >
                                <span className={teamInitial} style={hueStyle(team.name)} aria-hidden="true">
                                    {team.name.slice(0, 1).toUpperCase()}
                                </span>
                                <strong className="flex-1 min-w-0 text-[14px] font-semibold [overflow-wrap:anywhere]">
                                    {team.name}
                                </strong>
                                {team.owner_id === auth.id && (
                                    <span className={cn(role, roleOwner)}>
                                        <Crown size={12} weight="fill" /> Owner
                                    </span>
                                )}
                                {team.id === teamId ? (
                                    <span className={caption}>Current workspace</span>
                                ) : (
                                    <button
                                        type="button"
                                        className={button}
                                        onClick={() => router.put('/current-team', { team_id: team.id })}
                                    >
                                        Switch
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className={panelEmpty}>
                        <h3>No teams yet</h3>
                        <p>Create a team or join one with a team code.</p>
                    </div>
                )}
            </section>
        </div>
    );
}
