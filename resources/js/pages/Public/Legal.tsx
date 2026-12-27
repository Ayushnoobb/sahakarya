import { Head, Link } from '@inertiajs/react';
import { documents, updated } from '@/components/pages/public/legalDocuments';
import PublicLayout, { asideLink, entry, heading, lead, pageTitle } from '@/layouts/PublicLayout';

// The document bodies are plain prose, so their elements are styled from here.
const prose = [
    '[&_section]:scroll-mt-24 [&_section+section]:mt-12',
    '[&_:is(p,li)]:text-[16.5px] [&_:is(p,li)]:leading-[1.65] [&_:is(p,li)]:text-[color:var(--pen-2)]',
    '[&_:is(p,ul,div)+p]:mt-[14px] [&_p+ul]:mt-[14px]',
    '[&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2.5 [&_ul]:pl-5 [&_li::marker]:text-[color:var(--hot)]',
    '[&_b]:font-[650] [&_b]:text-[color:var(--pen)]',
    '[&_section_a]:font-semibold [&_section_a]:text-[color:var(--pen)] [&_section_a]:underline [&_section_a]:underline-offset-4',
    '[&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-[color:var(--pen)]',
].join(' ');
const tocHeading =
    'mb-[14px] font-mono text-[11.5px] font-medium tracking-[0.08em] text-balance text-[color:var(--pen-3)] uppercase';

export default function Legal({ document: slug }: { document: string }) {
    const page = documents[slug];
    return (
        <PublicLayout>
            <Head title={`${page.title} · Sahakarya`} />
            <article className="mx-auto max-w-[var(--pb-max)] px-[var(--pb-pad)] pt-[clamp(48px,7vw,96px)]">
                <header>
                    <p className={entry}>Legal · last updated {updated}</p>
                    <h1 className={pageTitle}>{page.title}</h1>
                    <p className={lead}>{page.summary}</p>
                    <nav aria-label="Legal documents" className="mt-9 flex flex-wrap gap-2">
                        {Object.entries(documents).map(([key, item]) => (
                            <Link
                                key={key}
                                href={`/legal/${key}`}
                                aria-current={key === slug ? 'page' : undefined}
                                className="rounded-full border border-[color:var(--rule)] px-4 py-2 text-[14.5px] font-semibold hover:border-[color:var(--pen)] aria-[current=page]:border-[color:var(--pen)] aria-[current=page]:bg-[var(--pen)] aria-[current=page]:text-[color:var(--paper)]"
                            >
                                {item.title}
                            </Link>
                        ))}
                    </nav>
                </header>
                <div className="mt-[clamp(40px,5vw,72px)] grid grid-cols-[240px_minmax(0,72ch)] gap-[clamp(32px,6vw,96px)] border-t border-[color:var(--rule)] pt-[clamp(32px,4vw,56px)] max-[980px]:grid-cols-[1fr]">
                    <nav aria-label="On this page" className="sticky top-24 self-start max-[980px]:static">
                        <h2 className={tocHeading}>On this page</h2>
                        <ol className="grid gap-2.5 text-[14.5px] text-[color:var(--pen-2)]">
                            {page.sections.map((section) => (
                                <li key={section.id}>
                                    <a href={`#${section.id}`} className="hover:text-[color:var(--hot)]">
                                        {section.heading}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>
                    <div className={prose}>
                        {page.sections.map((section, index) => (
                            <section key={section.id} id={section.id}>
                                <h2
                                    className={`${heading} mb-4 flex items-baseline gap-[14px] text-[length:clamp(22px,2.2vw,28px)] tracking-[-0.02em]`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="font-mono text-[13px] font-medium tracking-normal text-[color:var(--hot)]"
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    {section.heading}
                                </h2>
                                {section.body}
                            </section>
                        ))}
                        <p className="mt-12 border-t border-[color:var(--rule)] pt-6">
                            Questions about this page?{' '}
                            <Link href="/contact" className={asideLink}>
                                Write to us
                            </Link>
                            .
                        </p>
                    </div>
                </div>
            </article>
        </PublicLayout>
    );
}
