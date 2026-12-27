import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { BellRinging, ChatsCircle, IdentificationBadge, Kanban, UsersThree } from '@phosphor-icons/react';
import Brand from '@/components/ui/Brand';
import LoginFormContainer from '@/components/pages/welcome/LoginFormContainer';
import RegisterUserFormContainer from '@/components/pages/welcome/RegisterUserFormContainer';
import { cn } from '@/lib/utils';

const highlights = [
    { icon: Kanban, title: 'Boards that move with you', detail: 'Tasks with comments, files and a calendar.' },
    {
        icon: ChatsCircle,
        title: 'Conversations beside the work',
        detail: 'Channels, direct messages and file sharing.',
    },
    {
        icon: IdentificationBadge,
        title: 'An HR desk for your organization',
        detail: 'Shifts, attendance, leave and payslips.',
    },
    { icon: BellRinging, title: 'Nudges at the right time', detail: 'Notifications, reminders and email digests.' },
    { icon: UsersThree, title: 'One account, every team', detail: 'Switch workspaces without signing out.' },
];

const previewRow =
    'grid grid-cols-[auto_1fr_auto] items-center gap-[10px] py-[11px] px-[14px] border border-[#ffffff1f] rounded-[12px] bg-[#ffffff12] backdrop-blur-[10px]';
const previewDot = 'w-2 h-2 rounded-full';
const previewTitle = 'overflow-hidden text-[13px] font-[550] text-ellipsis whitespace-nowrap';
const previewNote = 'text-[#b6bcd0] text-[11.5px]';
const tab =
    'p-2 rounded-[9px] text-ink-3 text-[13.5px] font-semibold transition-[background,color] duration-150 ease-[ease] aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-(--shadow-sm)';

type Props = { invitation?: { email: string; teamName: string; registered: boolean }; joining?: { teamName: string } };

export default function Welcome({ invitation, joining }: Props) {
    const startRegistering = usePage().url.includes('mode=register') || (!!joining && !invitation);
    const [chosen, setRegistering] = useState(startRegistering);
    const registering = invitation ? !invitation.registered : chosen;
    return (
        <div className="teamspace min-h-dvh p-0 bg-surface [:root[data-theme='dark']_&]:bg-bg">
            <Head
                title={`${invitation ? `Join ${invitation.teamName}` : registering ? 'Create account' : 'Log in'} · Sahakarya`}
            />
            <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] min-h-dvh overflow-hidden max-[860px]:block">
                <aside className="relative isolate flex flex-col justify-between gap-[26px] m-[14px] py-9 px-11 overflow-hidden rounded-[24px] bg-[#0a0c18] text-[#eef0f8] max-[860px]:hidden">
                    <div
                        className="absolute -inset-[20%] -z-1 bg-[radial-gradient(32%_30%_at_22%_20%,#06b6d48c,transparent_70%),radial-gradient(38%_36%_at_62%_58%,#6d3df5a6,transparent_70%),radial-gradient(30%_30%_at_84%_86%,#f9731699,transparent_70%)] blur-[30px] animate-[sk-drift_22s_ease-in-out_infinite_alternate]"
                        aria-hidden="true"
                    />
                    <Link
                        href="/"
                        aria-label="Sahakarya home"
                        className="[&>.sk-brand]:text-white [&>.sk-brand]:text-[21px]"
                    >
                        <Brand size={34} />
                    </Link>
                    <div>
                        <span className="block mb-[18px] text-[#c9c4ff] text-[13px] font-[550] tracking-[0.02em]">
                            सहकार्य · working together
                        </span>
                        <h2 className="m-0 font-sans text-[length:clamp(42px,5vw,68px)] font-[650] leading-[1.02] tracking-[-0.035em]">
                            Make room for
                            <br />
                            <em className="pr-[0.1em] bg-[linear-gradient(100deg,#7fe3f5,#b3a6ff_45%,#ffb37a)] bg-clip-text text-transparent not-italic">
                                your team.
                            </em>
                        </h2>
                        <p className="max-w-[380px] mt-[18px] text-[#c4c9da] text-[15.5px] leading-[1.6]">
                            Projects, conversations and people operations in one calm, shared workspace.
                        </p>
                    </div>
                    <ul className="grid gap-3 m-0 p-0 list-none">
                        {highlights.map((item) => (
                            <li key={item.title} className="flex items-start gap-[14px]">
                                <span className="grid place-items-center shrink-0 w-[38px] h-[38px] border border-[#ffffff24] rounded-[11px] bg-[#ffffff14] text-white backdrop-blur-[8px]">
                                    <item.icon size={19} />
                                </span>
                                <div>
                                    <h3 className="text-[14px] font-semibold">{item.title}</h3>
                                    <p className="mt-[2px] text-[#b6bcd0] text-[13px]">{item.detail}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="grid gap-2 max-w-[340px] [@media(max-height:860px)]:hidden" aria-hidden="true">
                        <div className={cn(previewRow, 'animate-[sk-float_7s_ease-in-out_infinite]')}>
                            <i className={previewDot} style={{ background: '#22c55e' }} />
                            <b className={previewTitle}>Ship onboarding flow</b>
                            <small className={previewNote}>Completed</small>
                        </div>
                        <div className={cn(previewRow, 'ml-[26px] animate-[sk-float_7s_ease-in-out_-2.3s_infinite]')}>
                            <i className={previewDot} style={{ background: '#7b6ef9' }} />
                            <b className={previewTitle}>#general · Hero draft is up</b>
                            <small className={previewNote}>New message</small>
                        </div>
                        <div className={cn(previewRow, 'ml-[52px] animate-[sk-float_7s_ease-in-out_-4.6s_infinite]')}>
                            <i className={previewDot} style={{ background: '#f59e0b' }} />
                            <b className={previewTitle}>Annual leave · 3 days</b>
                            <small className={previewNote}>Approved</small>
                        </div>
                    </div>
                </aside>
                <main className="flex flex-col items-center justify-center gap-6 pt-10 px-8 pb-7 max-[860px]:min-h-dvh max-[860px]:py-7 max-[860px]:px-[22px]">
                    <Link
                        href="/"
                        className="hidden max-[860px]:block max-[860px]:self-start"
                        aria-label="Sahakarya home"
                    >
                        <Brand size={32} />
                    </Link>
                    <div className="w-full max-w-[380px] my-auto mx-0">
                        {invitation && (
                            <header>
                                <h1 className="m-0 font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                                    Join {invitation.teamName}
                                </h1>
                                <p className="mt-[10px] text-ink-3 text-[14.5px] leading-[1.7]">
                                    You were invited as <strong>{invitation.email}</strong>.
                                </p>
                            </header>
                        )}
                        {!invitation && (
                            <div
                                className="grid grid-cols-[1fr_1fr] gap-[2px] mb-8 p-[3px] rounded-[12px] bg-surface-3"
                                role="group"
                                aria-label="Account"
                            >
                                <button
                                    type="button"
                                    className={tab}
                                    aria-pressed={!registering}
                                    onClick={() => setRegistering(false)}
                                >
                                    Log in
                                </button>
                                <button
                                    type="button"
                                    className={tab}
                                    aria-pressed={registering}
                                    onClick={() => setRegistering(true)}
                                >
                                    Create account
                                </button>
                            </div>
                        )}
                        {joining && !invitation && (
                            <div
                                role="status"
                                className="mb-[25px] py-[14px] px-4 border border-tint-3 border-l-[3px] border-l-[#06b6d4] rounded-[12px] bg-tint"
                            >
                                <strong className="block text-brand-ink text-[13px] font-semibold">
                                    You’re joining {joining.teamName}
                                </strong>
                                <p className="mt-[5px] text-ink-2 text-[13px] leading-[1.65] [overflow-wrap:anywhere]">
                                    Create an account or log in and you’ll be added to the team right away.
                                </p>
                            </div>
                        )}
                        <div
                            className="animate-[sk-rise_0.35s_var(--ease-out)_both]"
                            key={registering ? 'register' : 'login'}
                        >
                            {registering ? (
                                <RegisterUserFormContainer onLogin={() => setRegistering(false)} />
                            ) : (
                                <LoginFormContainer onRegister={() => setRegistering(true)} />
                            )}
                        </div>
                    </div>
                    <p className="text-ink-4 text-[12.5px] text-center">One account. Multiple teams.</p>
                </main>
            </div>
        </div>
    );
}
