import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { featureGroups } from '@/components/pages/public/featureGroups';
import HeroStage from '@/components/pages/public/HeroStage';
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

const section = 'mx-auto max-w-[var(--pb-max)] px-[var(--pb-pad)] pt-[clamp(72px,9vw,130px)]';
const sectionHead = 'mb-11';
const sectionTitle = `${heading} text-[length:clamp(34px,4.6vw,64px)] leading-[0.98] tracking-[-0.04em]`;
const sectionLead = 'mt-[14px] max-w-[56ch] text-[18px] leading-[1.5]';

const mark =
    "relative whitespace-nowrap text-[color:var(--hot)] after:absolute after:right-[-1%] after:bottom-[0.03em] after:left-[-1%] after:h-[0.07em] after:rounded-full after:bg-[var(--hot)] after:opacity-55 after:content-[''] after:[transform:rotate(-0.8deg)]";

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
            <section className="mx-auto grid max-w-[var(--pb-max)] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-[clamp(32px,5vw,72px)] px-[var(--pb-pad)] pt-[clamp(48px,7vw,96px)] pb-[clamp(56px,7vw,96px)] max-[980px]:grid-cols-[1fr]">
                <div>
                    <p className={`${entry} animate-[sk-rise_0.9s_var(--ease-out)_both] motion-reduce:animate-none`}>
                        <b
                            lang="ne"
                            className="font-[family-name:'Anek_Devanagari',var(--font-sans)] text-[19px] text-[color:var(--hot)]"
                        >
                            सहकार्य
                        </b>{' '}
                        <i>sahakārya</i> · noun · the act of working together
                    </p>
                    <h1
                        className={`${pageTitle} animate-[sk-rise_0.9s_var(--ease-out)_0.08s_both] motion-reduce:animate-none`}
                    >
                        Tasks, talk and <span className={mark}>people ops</span> under one roof.
                    </h1>
                    <p
                        className={`${lead} animate-[sk-rise_0.9s_var(--ease-out)_0.16s_both] motion-reduce:animate-none`}
                    >
                        Sahakarya is a single workspace for the board your team plans on, the channel it talks in and
                        the HR desk that keeps shifts, leave and pay in order.
                    </p>
                    <div
                        className={`${actions} animate-[sk-rise_0.9s_var(--ease-out)_0.24s_both] motion-reduce:animate-none`}
                    >
                        <Link href={start} className={buttonLarge}>
                            {signedIn ? 'Open your workspace' : 'Start a workspace'}{' '}
                            <ArrowRight size={18} weight="bold" />
                        </Link>
                        <Link href="/features" className={link}>
                            Read the full feature list
                        </Link>
                    </div>
                </div>
                <HeroStage />
            </section>

            <div
                className="overflow-hidden border-y border-[color:var(--hair)] bg-[var(--paper-2)] text-[color:var(--pen)] [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]"
                aria-hidden="true"
            >
                <div className="flex w-max animate-[pb-roll_38s_linear_infinite] motion-reduce:animate-none">
                    {[...ticker, ...ticker].map((word, index) => (
                        <span
                            key={index}
                            className="inline-flex items-center py-[14px] font-[family-name:var(--display)] text-[22px] font-bold tracking-[-0.02em] whitespace-nowrap after:mx-[26px] after:text-[16px] after:text-[color:var(--hot)] after:content-['✺']"
                        >
                            {word}
                        </span>
                    ))}
                </div>
            </div>

            <section className={section} aria-labelledby="inside-heading">
                <header className={sectionHead} data-reveal>
                    <h2 id="inside-heading" className={sectionTitle}>
                        What’s inside
                    </h2>
                    <p className={`${sectionLead} text-[color:var(--pen-2)]`}>
                        Six parts that share one login, one set of people and one notification bell. Every picture here
                        is a real screenshot from a working workspace.
                    </p>
                </header>
                <div className="grid gap-[clamp(64px,8vw,120px)]">
                    {featureGroups.slice(0, 5).map((group, index) => (
                        <article
                            key={group.id}
                            className="group grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-[clamp(28px,5vw,80px)] max-[980px]:grid-cols-[1fr]"
                            data-reveal
                        >
                            <div className="not-max-[980px]:group-even:order-2">
                                <span className="font-mono text-[13px] text-[color:var(--hot)]">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <h3
                                    className={`${heading} mt-2.5 text-[length:clamp(28px,3.2vw,44px)] leading-[1.02] tracking-[-0.035em]`}
                                >
                                    {group.title}
                                </h3>
                                <p className="mt-[14px] max-w-[44ch] text-[17px] leading-[1.5] text-[color:var(--pen-2)]">
                                    {group.summary}
                                </p>
                                <ul className="mt-[22px] mb-[26px] grid border-t border-[color:var(--hair)]">
                                    {group.features.slice(0, 4).map((feature) => (
                                        <li
                                            key={feature.title}
                                            className="border-b border-[color:var(--hair)] py-[11px] text-[15px] font-semibold"
                                        >
                                            {feature.title}
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    href={`/features#${group.id}`}
                                    className={`${link} inline-flex items-center gap-1.5`}
                                >
                                    More on {group.title.toLowerCase()} <ArrowUpRight size={15} weight="bold" />
                                </Link>
                            </div>
                            <figure
                                className={`${shot} bg-[var(--paper-2)] ${index % 2 ? 'group-hover:[transform:translateY(-6px)_rotate(0.4deg)]' : 'group-hover:[transform:translateY(-6px)_rotate(-0.4deg)]'}`}
                            >
                                <img
                                    className={shotImage}
                                    src={group.image}
                                    alt={group.alt}
                                    width={group.width}
                                    height={group.height}
                                    loading="lazy"
                                />
                            </figure>
                        </article>
                    ))}
                </div>
            </section>

            <section
                className="mx-auto mt-[clamp(72px,9vw,130px)] w-[min(100%,calc(100%_-_2*var(--pb-pad)_+_40px),calc(var(--pb-max)_-_2*var(--pb-pad)_+_40px))] rounded-[40px] bg-[#1c1915] text-[#f3efe6] max-[720px]:rounded-[28px]"
                aria-labelledby="hr-heading"
            >
                <div className="px-5 py-[clamp(48px,6vw,88px)] max-[500px]:px-[var(--pb-pad)]">
                    <header className={sectionHead}>
                        <h2 id="hr-heading" className={sectionTitle}>
                            An HR desk, next door to the work
                        </h2>
                        <p className={`${sectionLead} opacity-[0.72]`}>
                            Switch HR on for an organization and the people side lives where the team already is.
                            Records are visible only to the employee and their HR admins.
                        </p>
                    </header>
                    <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-[clamp(28px,4vw,64px)] max-[980px]:grid-cols-[1fr]">
                        <dl className={ledger} data-reveal>
                            {(featureGroups.find((group) => group.id === 'hr')?.features ?? []).map((feature) => (
                                <div key={feature.title} className={ledgerRow}>
                                    <dt className={ledgerTerm}>{feature.title}</dt>
                                    <dd className={ledgerDetail}>{feature.detail}</dd>
                                </div>
                            ))}
                        </dl>
                        <figure className={`${shot} bg-[#ffffff14]`} data-reveal>
                            <img
                                className={shotImage}
                                src="/site/hr.jpg"
                                alt="The HR workspace showing a published roster and attendance"
                                width={2320}
                                height={1600}
                                loading="lazy"
                            />
                        </figure>
                    </div>
                </div>
            </section>

            <section className={section} aria-labelledby="start-heading">
                <header className={sectionHead}>
                    <h2 id="start-heading" className={sectionTitle}>
                        Starting takes an afternoon, at most
                    </h2>
                </header>
                <ol
                    className="grid grid-cols-[repeat(3,minmax(0,1fr))] border-t border-[color:var(--rule)] max-[720px]:grid-cols-[1fr]"
                    data-reveal
                >
                    {steps.map((step, index) => (
                        <li
                            key={step.title}
                            className={`group border-[color:var(--rule)] pt-7 pr-7 pb-2 max-[720px]:border-b max-[720px]:px-0 max-[720px]:py-6 ${index > 0 ? 'not-max-[720px]:border-l not-max-[720px]:pl-7' : ''}`}
                        >
                            <span
                                aria-hidden="true"
                                className="block font-[family-name:var(--display)] text-[length:clamp(80px,10vw,150px)] leading-[0.8] font-bold tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_var(--pen-3)] group-hover:text-[color:var(--hot)] group-hover:[-webkit-text-stroke-color:var(--hot)]"
                            >
                                {index + 1}
                            </span>
                            <h3 className={`${heading} mt-7 text-[24px] tracking-[-0.025em]`}>{step.title}</h3>
                            <p className="mt-2 max-w-[32ch] leading-[1.5] text-[color:var(--pen-2)]">{step.detail}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className={closing} data-reveal>
                <h2 className={closingTitle}>
                    Bring the team.
                    <br />
                    We’ll keep the rest in one place.
                </h2>
                <div className={actions}>
                    <Link href={start} className={buttonLarge}>
                        {signedIn ? 'Open your workspace' : 'Start a workspace'} <ArrowRight size={18} weight="bold" />
                    </Link>
                    <Link href="/contact" className={link}>
                        Or talk to us first
                    </Link>
                </div>
            </section>
        </PublicLayout>
    );
}
