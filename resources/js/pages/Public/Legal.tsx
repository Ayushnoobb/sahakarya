import { Head, Link } from '@inertiajs/react';
import { documents, updated } from '@/components/pages/public/legalDocuments';
import PublicLayout from '@/layouts/PublicLayout';

export default function Legal({ document: slug }: { document: string }) {
    const page = documents[slug];
    return (
        <PublicLayout>
            <Head title={`${page.title} · Sahakarya`} />
            <article className="pb-legal">
                <header className="pb-legal-head">
                    <p className="pb-entry">Legal · last updated {updated}</p>
                    <h1>{page.title}</h1>
                    <p className="pb-lead">{page.summary}</p>
                    <nav aria-label="Legal documents" className="pb-legal-tabs">
                        {Object.entries(documents).map(([key, item]) => (
                            <Link key={key} href={`/legal/${key}`} aria-current={key === slug ? 'page' : undefined}>
                                {item.title}
                            </Link>
                        ))}
                    </nav>
                </header>
                <div className="pb-legal-body">
                    <nav aria-label="On this page" className="pb-legal-toc">
                        <h2>On this page</h2>
                        <ol>
                            {page.sections.map((section) => (
                                <li key={section.id}>
                                    <a href={`#${section.id}`}>{section.heading}</a>
                                </li>
                            ))}
                        </ol>
                    </nav>
                    <div className="pb-legal-text">
                        {page.sections.map((section, index) => (
                            <section key={section.id} id={section.id}>
                                <h2>
                                    <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                                    {section.heading}
                                </h2>
                                {section.body}
                            </section>
                        ))}
                        <p className="pb-aside">
                            Questions about this page? <Link href="/contact">Write to us</Link>.
                        </p>
                    </div>
                </div>
            </article>
        </PublicLayout>
    );
}
