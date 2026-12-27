import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { featureGroups } from '@/components/pages/public/featureGroups';
import PublicLayout from '@/layouts/PublicLayout';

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
            <Head title="Features · Sahakarya" />
            <section className="pb-title">
                <p className="pb-entry">
                    The complete list · {total} features in {featureGroups.length} parts
                </p>
                <h1>Everything it does, written down plainly.</h1>
                <p className="pb-lead">
                    No tiers and no “coming soon”. If it is on this page, it is in the product today.
                </p>
            </section>

            <div className="pb-catalog">
                <nav aria-label="Feature areas" className="pb-toc">
                    {featureGroups.map((group, index) => (
                        <a
                            key={group.id}
                            href={`#${group.id}`}
                            aria-current={activeSection === group.id ? 'location' : undefined}
                        >
                            <span>{String(index + 1).padStart(2, '0')}</span>
                            {group.title}
                        </a>
                    ))}
                </nav>
                <div>
                    {featureGroups.map((group, index) => (
                        <section
                            key={group.id}
                            id={group.id}
                            className="pb-part"
                            aria-labelledby={`${group.id}-heading`}
                        >
                            <header>
                                <span>{String(index + 1).padStart(2, '0')}</span>
                                <h2 id={`${group.id}-heading`}>{group.title}</h2>
                                <p>{group.summary}</p>
                            </header>
                            <figure className="pb-shot" data-reveal>
                                <img src={group.image} alt={group.alt} loading="lazy" />
                            </figure>
                            <dl className="pb-ledger">
                                {group.features.map((feature) => (
                                    <div key={feature.title}>
                                        <dt>{feature.title}</dt>
                                        <dd>{feature.detail}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </div>

            <section className="pb-close" data-reveal>
                <h2>
                    Reading about it is slower
                    <br />
                    than trying it.
                </h2>
                <div className="pb-actions">
                    <Link href="/login?mode=register" className="pb-button is-large">
                        Start a workspace <ArrowRight size={18} weight="bold" />
                    </Link>
                    <Link href="/contact" className="pb-link">
                        Ask for a walkthrough
                    </Link>
                </div>
            </section>
        </PublicLayout>
    );
}
