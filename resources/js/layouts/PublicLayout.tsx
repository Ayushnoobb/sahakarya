import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, List, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import Brand from '@/components/ui/Brand';
import type { TeamPageProps } from '@/types/teams';

const links = [
    { href: '/', label: 'Home' },
    { href: '/features', label: 'Features' },
    { href: '/contact', label: 'Contact' },
];

// The public palette: warm paper, dark pen and one coral accent, with its own dark set.
const palette = [
    '[--paper:#f3efe6] [--paper-2:#ebe6da] [--pen:#16130f] [--pen-2:#57504a] [--pen-3:#8d857b]',
    '[--rule:#16130f2e] [--hair:#16130f1a] [--hot:#e2553a] [--hot-ink:#fff6ee]',
    '[--soft:0_1px_2px_#16130f0f,0_12px_32px_-12px_#16130f2e]',
    '[--lift:0_2px_4px_#16130f12,0_30px_70px_-24px_#16130f4d]',
    "[--pb-max:1440px] [--pb-pad:clamp(18px,4vw,56px)] [--display:'Bricolage_Grotesque',var(--font-sans)]",
    "[:root[data-theme='dark']_&]:[--paper:#12100d] [:root[data-theme='dark']_&]:[--paper-2:#1b1814]",
    "[:root[data-theme='dark']_&]:[--pen:#f3efe6] [:root[data-theme='dark']_&]:[--pen-2:#b9b1a5]",
    "[:root[data-theme='dark']_&]:[--pen-3:#857d72] [:root[data-theme='dark']_&]:[--rule:#f3efe633]",
    "[:root[data-theme='dark']_&]:[--hair:#f3efe61f] [:root[data-theme='dark']_&]:[--hot:#ff5a36]",
    "[:root[data-theme='dark']_&]:[--hot-ink:#160c08]",
    "[:root[data-theme='dark']_&]:[--soft:0_1px_2px_#00000040,0_12px_32px_-12px_#00000080]",
    "[:root[data-theme='dark']_&]:[--lift:0_2px_4px_#00000040,0_30px_70px_-24px_#000000b3]",
].join(' ');

// Elements marked data-reveal stay hidden until the observer below adds is-in,
// and only once the script has confirmed it can show them (is-animated).
const reveals = [
    'motion-safe:[&.is-animated_[data-reveal]]:opacity-0',
    'motion-safe:[&.is-animated_[data-reveal]]:[transform:translateY(34px)]',
    'motion-safe:[&.is-animated_[data-reveal]]:[transition:opacity_0.9s_var(--ease-out),transform_0.9s_var(--ease-out)]',
    'motion-safe:[&.is-animated_[data-reveal].is-in]:opacity-100',
    'motion-safe:[&.is-animated_[data-reveal].is-in]:[transform:none]',
].join(' ');

const site = [
    'teamspace min-h-screen overflow-x-clip bg-[var(--paper)] font-sans text-[16px] leading-[1.5] tracking-[-0.003em] text-[color:var(--pen)]',
    'selection:bg-[var(--hot)] selection:text-[color:var(--hot-ink)]',
    '[&_:is(a,button):focus-visible]:outline-2 [&_:is(a,button):focus-visible]:outline-offset-[3px] [&_:is(a,button):focus-visible]:outline-[color:var(--hot)]',
    palette,
    reveals,
].join(' ');

export const heading = 'font-[family-name:var(--display)] font-bold text-balance';
export const pageTitle = `${heading} mt-[22px] text-[length:clamp(42px,5.4vw,84px)] leading-[1.02] tracking-[-0.045em] [overflow-wrap:anywhere] max-[720px]:leading-[1.04]`;
export const entry = 'font-mono text-[13px] text-[color:var(--pen-2)]';
export const lead = 'mt-7 max-w-[52ch] text-[length:clamp(17px,1.45vw,20px)] leading-[1.5] text-[color:var(--pen-2)]';
export const actions = 'mt-10 flex flex-wrap items-center gap-7';
export const link = 'font-semibold underline decoration-[1.5px] underline-offset-[5px] hover:text-[color:var(--hot)]';
const buttonBase =
    'inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[var(--pen)] font-[650] text-[color:var(--paper)] [box-shadow:var(--soft)] [transition:transform_0.25s_var(--ease-out),box-shadow_0.25s_var(--ease-out),background_0.25s] hover:bg-[var(--hot)] hover:text-[color:var(--hot-ink)] hover:[box-shadow:var(--lift)] hover:[transform:translateY(-2px)] disabled:cursor-wait disabled:opacity-60 [&_svg]:[transition:transform_0.25s_var(--ease-out)] [&:hover_svg]:[transform:translateX(3px)]';
export const button = `${buttonBase} px-5 py-[11px] text-[14.5px]`;
export const buttonLarge = `${buttonBase} px-7 py-[17px] text-[16.5px]`;
export const aside = 'mt-6 text-[14.5px] text-[color:var(--pen-2)]';
export const asideLink = 'font-semibold text-[color:var(--pen)] underline underline-offset-4';
export const closing = 'mx-auto max-w-[var(--pb-max)] px-[var(--pb-pad)] pt-[clamp(80px,11vw,160px)]';
export const closingTitle = `${heading} text-[length:clamp(38px,6.4vw,96px)] leading-[0.96] tracking-[-0.045em]`;
export const shot =
    'm-0 rounded-[28px] p-[clamp(10px,1.4vw,18px)] [transition:transform_0.6s_cubic-bezier(0.2,0.8,0.2,1)]';
export const shotImage =
    'block max-h-[520px] w-full rounded-[16px] bg-[#f1f0ec] object-cover [box-shadow:var(--soft)] [object-position:top_left]';
const ledgerRule = 'border-[color:color-mix(in_srgb,currentColor_24%,transparent)]';
export const ledger = `grid grid-cols-[1fr] gap-x-12 border-t ${ledgerRule}`;
export const ledgerRow = `grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 border-b py-5 ${ledgerRule} max-[720px]:grid-cols-[1fr] max-[720px]:gap-1`;
export const ledgerTerm = 'font-[family-name:var(--display)] text-[18px] leading-[1.2] font-bold tracking-[-0.015em]';
export const ledgerDetail = 'm-0 text-[15px] leading-[1.5] opacity-[0.74]';

const footerNav = 'grid content-start gap-2.5 text-[15px] [&>a:hover]:text-[color:var(--hot)]';
const footerHeading =
    'mb-1.5 font-mono text-[11.5px] font-medium tracking-[0.08em] text-balance text-[color:var(--pen-3)] uppercase';

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<TeamPageProps>();
    const [open, setOpen] = useState(false);
    const path = url.split(/[?#]/)[0];
    const signedIn = !!props.auth;
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const element = root.current;
        if (!element || !('IntersectionObserver' in window)) return;
        element.classList.add('is-animated');
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    entry.target.classList.add('is-in');
                    observer.unobserve(entry.target);
                }
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
        );
        element.querySelectorAll('[data-reveal]').forEach((target) => observer.observe(target));
        return () => observer.disconnect();
    }, [path]);
    const menuItem = open ? 'max-[720px]:inline-flex' : 'max-[720px]:hidden';
    return (
        <div className={site} ref={root}>
            <a
                href="#main"
                className="absolute left-[-9999px] focus:top-3 focus:left-4 focus:z-[60] focus:bg-[var(--pen)] focus:px-[14px] focus:py-2 focus:text-[color:var(--paper)]"
            >
                Skip to content
            </a>
            <header className="sticky top-0 z-40 flex items-center gap-9 border-b border-[color:var(--hair)] bg-[color-mix(in_srgb,var(--paper)_84%,transparent)] px-[max(var(--pb-pad),calc((100%_-_var(--pb-max))/2_+_var(--pb-pad)))] py-[14px] backdrop-blur-[14px] backdrop-saturate-[1.3] max-[720px]:flex-wrap max-[720px]:gap-3">
                <Link href="/" aria-label="Sahakarya home">
                    <Brand size={28} />
                </Link>
                <nav
                    aria-label="Main"
                    className={`mr-auto flex gap-7 ${open ? 'max-[720px]:order-3 max-[720px]:grid max-[720px]:basis-full max-[720px]:gap-1 max-[720px]:pb-2' : 'max-[720px]:hidden'}`}
                >
                    {links.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={path === item.href ? 'page' : undefined}
                            className={`inline-flex border-b-2 border-b-transparent py-1.5 text-[15px] font-semibold ${
                                open
                                    ? 'max-[720px]:border-b max-[720px]:border-b-[color:var(--hair)] max-[720px]:py-3 max-[720px]:text-[20px] not-max-[720px]:hover:border-b-[color:var(--hot)] not-max-[720px]:aria-[current=page]:border-b-[color:var(--hot)]'
                                    : 'hover:border-b-[color:var(--hot)] aria-[current=page]:border-b-[color:var(--hot)]'
                            }`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
                {/* The theme toggle is shared with the app shell; here it takes the paper palette. */}
                <div
                    className={`flex items-center gap-5 max-[720px]:ml-auto max-[720px]:gap-3 [&>button]:rounded-full! [&>button]:border! [&>button]:border-[color:var(--hair)]! [&>button]:bg-transparent! [&>button]:text-[color:var(--pen)]! [&>button]:shadow-none! ${open ? 'max-[720px]:flex-wrap' : ''}`}
                >
                    <ThemeToggle />
                    {signedIn ? (
                        <Link href="/dashboard" className={`${button} ${menuItem}`}>
                            Open workspace <ArrowUpRight size={16} weight="bold" />
                        </Link>
                    ) : (
                        <>
                            <Link href="/login" className={`${link} ${menuItem}`}>
                                Log in
                            </Link>
                            <Link href="/login?mode=register" className={`${button} ${menuItem}`}>
                                Start free <ArrowUpRight size={16} weight="bold" />
                            </Link>
                        </>
                    )}
                    <button
                        type="button"
                        className="hidden size-10 shrink-0 cursor-pointer place-items-center [transition:background_0.12s,color_0.12s] max-[720px]:grid"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        aria-expanded={open}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? <X size={19} /> : <List size={19} />}
                    </button>
                </div>
            </header>
            <main id="main">{children}</main>
            <footer className="mt-[clamp(90px,12vw,170px)] overflow-hidden border-t border-[color:var(--rule)]">
                <div className="relative z-[1] mx-auto grid max-w-[var(--pb-max)] grid-cols-[1.7fr_repeat(4,1fr)] gap-8 px-[var(--pb-pad)] pt-12 max-[980px]:grid-cols-[1fr_1fr]">
                    <p className="max-w-[30ch] font-[family-name:var(--display)] text-[22px] leading-[1.2] font-bold tracking-[-0.02em]">
                        Sahakarya is one workspace for a team’s tasks, conversations and people operations.
                    </p>
                    <nav aria-label="Product" className={footerNav}>
                        <h2 className={footerHeading}>Product</h2>
                        <Link href="/features#projects">Boards</Link>
                        <Link href="/features#chat">Chat</Link>
                        <Link href="/features#hr">HR & payroll</Link>
                        <Link href="/features">Everything</Link>
                    </nav>
                    <nav aria-label="Account" className={footerNav}>
                        <h2 className={footerHeading}>Account</h2>
                        <Link href="/login">Log in</Link>
                        <Link href="/login?mode=register">Create account</Link>
                        <Link href="/forgot-password">Reset password</Link>
                    </nav>
                    <nav aria-label="Legal" className={footerNav}>
                        <h2 className={footerHeading}>Legal</h2>
                        <Link href="/legal/privacy">Privacy policy</Link>
                        <Link href="/legal/terms">Terms of use</Link>
                        <Link href="/legal/cookies">Cookie policy</Link>
                    </nav>
                    <nav aria-label="Company" className={footerNav}>
                        <h2 className={footerHeading}>Talk to us</h2>
                        <Link href="/contact">Contact</Link>
                        <Link href="/contact">Ask for a demo</Link>
                    </nav>
                </div>
                <p
                    className="mt-7 mb-[-0.16em] px-[var(--pb-pad)] text-center font-[family-name:'Anek_Devanagari',var(--font-sans)] text-[length:clamp(110px,25vw,400px)] leading-none font-bold tracking-[-0.02em] whitespace-nowrap text-[color:color-mix(in_srgb,var(--hot)_20%,var(--paper))] select-none"
                    aria-hidden="true"
                >
                    सहकार्य
                </p>
                <p className="relative flex justify-between gap-4 border-t border-[color:var(--rule)] bg-[var(--paper)] px-[max(var(--pb-pad),calc((100%_-_var(--pb-max))/2_+_var(--pb-pad)))] py-[14px] font-mono text-[12px] text-[color:var(--pen-2)] max-[720px]:flex-col">
                    <span>© {new Date().getFullYear()} Sahakarya</span>
                    <span>सहकार्य — working together</span>
                </p>
            </footer>
        </div>
    );
}
