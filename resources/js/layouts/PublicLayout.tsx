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

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<TeamPageProps>();
    const [open, setOpen] = useState(false);
    const path = url.split(/[?#]/)[0];
    const signedIn = !!props.auth;
    const site = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const root = site.current;
        if (!root || !('IntersectionObserver' in window)) return;
        root.classList.add('is-animated');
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
        root.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
        return () => observer.disconnect();
    }, [path]);
    return (
        <div className="teamspace pb-site" ref={site}>
            <a href="#main" className="pb-skip">
                Skip to content
            </a>
            <header className={`pb-nav ${open ? 'is-open' : ''}`}>
                <Link href="/" aria-label="Sahakarya home" className="pb-nav-brand">
                    <Brand size={28} />
                </Link>
                <nav aria-label="Main" className="pb-nav-links">
                    {links.map((link) => (
                        <Link key={link.href} href={link.href} aria-current={path === link.href ? 'page' : undefined}>
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <div className="pb-nav-actions">
                    <ThemeToggle />
                    {signedIn ? (
                        <Link href="/dashboard" className="pb-button">
                            Open workspace <ArrowUpRight size={16} weight="bold" />
                        </Link>
                    ) : (
                        <>
                            <Link href="/login" className="pb-link">
                                Log in
                            </Link>
                            <Link href="/login?mode=register" className="pb-button">
                                Start free <ArrowUpRight size={16} weight="bold" />
                            </Link>
                        </>
                    )}
                    <button
                        type="button"
                        className="sk-icon-action pb-nav-toggle"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        aria-expanded={open}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? <X size={19} /> : <List size={19} />}
                    </button>
                </div>
            </header>
            <main id="main">{children}</main>
            <footer className="pb-footer">
                <div className="pb-footer-cols">
                    <p>Sahakarya is one workspace for a team’s tasks, conversations and people operations.</p>
                    <nav aria-label="Product">
                        <h2>Product</h2>
                        <Link href="/features#projects">Boards</Link>
                        <Link href="/features#chat">Chat</Link>
                        <Link href="/features#hr">HR & payroll</Link>
                        <Link href="/features">Everything</Link>
                    </nav>
                    <nav aria-label="Account">
                        <h2>Account</h2>
                        <Link href="/login">Log in</Link>
                        <Link href="/login?mode=register">Create account</Link>
                        <Link href="/forgot-password">Reset password</Link>
                    </nav>
                    <nav aria-label="Legal">
                        <h2>Legal</h2>
                        <Link href="/legal/privacy">Privacy policy</Link>
                        <Link href="/legal/terms">Terms of use</Link>
                        <Link href="/legal/cookies">Cookie policy</Link>
                    </nav>
                    <nav aria-label="Company">
                        <h2>Talk to us</h2>
                        <Link href="/contact">Contact</Link>
                        <Link href="/contact">Ask for a demo</Link>
                    </nav>
                </div>
                <p className="pb-wordmark" aria-hidden="true">
                    सहकार्य
                </p>
                <p className="pb-footer-note">
                    <span>© {new Date().getFullYear()} Sahakarya</span>
                    <span>सहकार्य — working together</span>
                </p>
            </footer>
        </div>
    );
}
