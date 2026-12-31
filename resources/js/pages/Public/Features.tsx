import { Link } from '@inertiajs/react';
import { ArrowRight } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { featureGroups } from '@/components/pages/public/featureGroups';
import PublicLayout, {
    actions,
    buttonLarge,
    closing,
    closingTitle,
    entry,
    heading,
    lead,
    ledger,
    ledgerDetail,
    ledgerRow,
    ledgerTerm,
    link,
    pageTitle,
    shot,
    shotImage,
} from '@/layouts/PublicLayout';

export default function Features() {
    const total = featureGroups.reduce((count, group) => count + group.features.length, 0);
    const [activeSection, setActiveSection] = useState(featureGroups[0]?.id);

    useEffect(() => {
        const sections = featureGroups.flatMap(({ id }) => {
            const section = document.getElementById(id);
            return section ? [section] : [];
        });
        let frame = 0;

        function updateActiveSection() {
            frame = 0;
            let current = sections[0];
            for (const section of sections) {
                if (section.getBoundingClientRect().top > 96) break;
                current = section;
            }
            setActiveSection(current?.id);
        }

        function scheduleUpdate() {
            if (!frame) frame = window.requestAnimationFrame(updateActiveSection);
        }

        const observer = new ResizeObserver(scheduleUpdate);
        sections.forEach((section) => observer.observe(section));
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('resize', scheduleUpdate);
        window.addEventListener('hashchange', scheduleUpdate);
        scheduleUpdate();

        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', scheduleUpdate);
            window.removeEventListener('resize', scheduleUpdate);
            window.removeEventListener('hashchange', scheduleUpdate);
            window.cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <PublicLayout>
            <section className="mx-auto max-w-[var(--pb-max)] px-[var(--pb-pad)] pt-[clamp(48px,7vw,96px)] pb-[clamp(40px,5vw,64px)]">
                <p className={entry}>
                    The complete list · {total} features in {featureGroups.length} parts
                </p>
                <h1 className={`${pageTitle} max-w-[14ch]`}>Everything it does, written down plainly.</h1>
                <p className={lead}>
                    No tiers and no “coming soon”. If it is on this page, it is in the product today.
                </p>
            </section>

            <div className="mx-auto grid max-w-[var(--pb-max)] grid-cols-[250px_minmax(0,1fr)] gap-[clamp(28px,5vw,80px)] border-t border-[color:var(--rule)] px-[var(--pb-pad)] max-[980px]:grid-cols-[1fr]">
                <nav
                    aria-label="Feature areas"
                    className="sticky top-[78px] grid self-start pt-7 max-[980px]:static max-[980px]:grid-cols-[1fr_1fr] max-[980px]:gap-x-6 max-[720px]:grid-cols-[1fr]"
                >
                    {featureGroups.map((group, index) => (
                        <a
                            key={group.id}
                            href={`#${group.id}`}
                            aria-current={activeSection === group.id ? 'location' : undefined}
                            className="group flex gap-3 border-b border-[color:var(--hair)] py-2.5 text-[15px] font-semibold hover:text-[color:var(--hot)] aria-[current=location]:bg-[color-mix(in_srgb,var(--hot)_9%,transparent)] aria-[current=location]:font-bold aria-[current=location]:[box-shadow:inset_0_-2px_var(--hot)]"
                        >
                            <span className="font-mono text-[12px] text-[color:var(--pen-3)] group-aria-[current=location]:text-[color:var(--hot)]">
                                {String(index + 1).padStart(2, '0')}
                            </span>
                            {group.title}
                        </a>
                    ))}
                </nav>
                <div>
                    {featureGroups.map((group, index) => (
                        <section
                            key={group.id}
                            id={group.id}
                            className="scroll-mt-[70px] border-b border-[color:var(--rule)] py-14 last:border-b-0"
                            aria-labelledby={`${group.id}-heading`}
                        >
                            <header className="mb-[30px]">
                                <span className="font-mono text-[13px] text-[color:var(--hot)]">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <h2
                                    id={`${group.id}-heading`}
                                    className={`${heading} mt-1.5 text-[length:clamp(32px,4vw,54px)] leading-none tracking-[-0.04em]`}
                                >
                                    {group.title}
                                </h2>
                                <p className="mt-3 max-w-[54ch] text-[17px] leading-[1.5] text-[color:var(--pen-2)]">
                                    {group.summary}
                                </p>
                            </header>
                            <figure className={`${shot} mb-[30px] bg-[var(--paper-2)]`} data-reveal>
                                <img
                                    className={shotImage}
                                    src={group.image}
                                    alt={group.alt}
                                    width={group.width}
                                    height={group.height}
                                    loading="lazy"
                                />
                            </figure>
                            <dl className={ledger}>
                                {group.features.map((feature) => (
                                    <div key={feature.title} className={ledgerRow}>
                                        <dt className={ledgerTerm}>{feature.title}</dt>
                                        <dd className={ledgerDetail}>{feature.detail}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </div>

            <section className={closing} data-reveal>
                <h2 className={closingTitle}>
                    Reading about it is slower
                    <br />
                    than trying it.
                </h2>
                <div className={actions}>
                    <Link href="/login?mode=register" className={buttonLarge}>
                        Start a workspace <ArrowRight size={18} weight="bold" />
                    </Link>
                    <Link href="/contact" className={link}>
                        Ask for a walkthrough
                    </Link>
                </div>
            </section>
        </PublicLayout>
    );
}
