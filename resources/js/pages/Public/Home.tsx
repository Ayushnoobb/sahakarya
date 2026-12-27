import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { featureGroups } from '@/components/pages/public/featureGroups';
import HeroStage from '@/components/pages/public/HeroStage';
import PublicLayout from '@/layouts/PublicLayout';
import type { TeamPageProps } from '@/types/teams';

const ticker = [
    'Boards',
    'Comments',
    'Calendar',
    'Channels',
    'Direct messages',
    'Reminders',
    'Roster',
    'Attendance',
    'Leave',
    'Payslips',
    'Digests',
    'Join links',
    'File sharing',
    'Search',
];

const steps = [
    { title: 'Name your workspace', detail: 'Sign up and create a team. About a minute.' },
    { title: 'Send one link', detail: 'Teammates open it, sign up and land inside the workspace.' },
    { title: 'Get on with it', detail: 'Plan on a board, talk in a channel, let reminders do the chasing.' },
];

export default function Home() {
    const signedIn = !!usePage<TeamPageProps>().props.auth;
    const start = signedIn ? '/dashboard' : '/login?mode=register';
    return (
        <PublicLayout>
            <Head title="Sahakarya · Tasks, chat and HR in one workspace" />
            <section className="pb-hero">
                <div className="pb-hero-copy">
                    <p className="pb-entry">
                        <b lang="ne">सहकार्य</b> <i>sahakārya</i> · noun · the act of working together
                    </p>
                    <h1>
                        Tasks, talk and <span className="pb-mark">people ops</span> under one roof.
                    </h1>
                    <p className="pb-lead">
                        Sahakarya is a single workspace for the board your team plans on, the channel it talks in and
                        the HR desk that keeps shifts, leave and pay in order.
                    </p>
                    <div className="pb-actions">
                        <Link href={start} className="pb-button is-large">
                            {signedIn ? 'Open your workspace' : 'Start a workspace'}{' '}
                            <ArrowRight size={18} weight="bold" />
                        </Link>
                        <Link href="/features" className="pb-link">
                            Read the full feature list
                        </Link>
                    </div>
                </div>
                <HeroStage />
            </section>

            <div className="pb-ticker" aria-hidden="true">
                <div>
                    {[...ticker, ...ticker].map((word, index) => (
                        <span key={index}>{word}</span>
                    ))}
                </div>
            </div>

            <section className="pb-section" aria-labelledby="inside-heading">
                <header className="pb-head" data-reveal>
                    <h2 id="inside-heading">What’s inside</h2>
                    <p>
                        Six parts that share one login, one set of people and one notification bell. Every picture here
                        is a real screenshot from a working workspace.
                    </p>
                </header>
                <div className="pb-rows">
                    {featureGroups.slice(0, 5).map((group, index) => (
                        <article key={group.id} className="pb-row" data-reveal>
                            <div className="pb-row-copy">
                                <span className="pb-index-no">{String(index + 1).padStart(2, '0')}</span>
                                <h3>{group.title}</h3>
                                <p>{group.summary}</p>
                                <ul>
                                    {group.features.slice(0, 4).map((feature) => (
                                        <li key={feature.title}>{feature.title}</li>
                                    ))}
                                </ul>
                                <Link href={`/features#${group.id}`} className="pb-link">
                                    More on {group.title.toLowerCase()} <ArrowUpRight size={15} weight="bold" />
                                </Link>
                            </div>
                            <figure className="pb-shot">
                                <img src={group.image} alt={group.alt} loading="lazy" />
                            </figure>
                        </article>
                    ))}
                </div>
            </section>

            <section className="pb-ink" aria-labelledby="hr-heading">
                <div className="pb-ink-inner">
                    <header className="pb-head">
                        <h2 id="hr-heading">An HR desk, next door to the work</h2>
                        <p>
                            Switch HR on for an organization and the people side lives where the team already is.
                            Records are visible only to the employee and their HR admins.
                        </p>
                    </header>
                    <div className="pb-ink-body">
                        <dl className="pb-ledger" data-reveal>
                            {(featureGroups.find((group) => group.id === 'hr')?.features ?? []).map((feature) => (
                                <div key={feature.title}>
                                    <dt>{feature.title}</dt>
                                    <dd>{feature.detail}</dd>
                                </div>
                            ))}
                        </dl>
                        <figure className="pb-shot" data-reveal>
                            <img
                                src="/site/hr.jpg"
                                alt="The HR workspace showing a published roster and attendance"
                                loading="lazy"
                            />
                        </figure>
                    </div>
                </div>
            </section>

            <section className="pb-section" aria-labelledby="start-heading">
                <header className="pb-head">
                    <h2 id="start-heading">Starting takes an afternoon, at most</h2>
                </header>
                <ol className="pb-steps" data-reveal>
                    {steps.map((step, index) => (
                        <li key={step.title}>
                            <span aria-hidden="true">{index + 1}</span>
                            <h3>{step.title}</h3>
                            <p>{step.detail}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="pb-close" data-reveal>
                <h2>
                    Bring the team.
                    <br />
                    We’ll keep the rest in one place.
                </h2>
                <div className="pb-actions">
                    <Link href={start} className="pb-button is-large">
                        {signedIn ? 'Open your workspace' : 'Start a workspace'} <ArrowRight size={18} weight="bold" />
                    </Link>
                    <Link href="/contact" className="pb-link">
                        Or talk to us first
                    </Link>
                </div>
            </section>
        </PublicLayout>
    );
}
