import { Link, usePage } from '@inertiajs/react';
import {
    Bank,
    Receipt,
    CalendarDots,
    CaretDown,
    Clock,
    Files,
    HandCoins,
    IdentificationBadge,
    Money,
    Sun,
    TreeStructure,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { navItem, navItemActive, navItemIdle } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';

type Desk = NonNullable<TeamPageProps['hrDesk']>;

const payrollSections = ['payroll', 'advances', 'loans', 'reimbursements'];
const adminSections = ['schedule', 'hierarchy'];
const sections = [
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'schedule', label: 'Schedule', icon: CalendarDots },
    { id: 'leave', label: 'Leave', icon: Sun },
    { id: 'payroll', label: 'Payroll', icon: Money },
    { id: 'advances', label: 'Advances', icon: HandCoins },
    { id: 'loans', label: 'Loans', icon: Bank },
    { id: 'reimbursements', label: 'Reimbursements', icon: Receipt },
    { id: 'documents', label: 'Documents', icon: Files },
    { id: 'hierarchy', label: 'Hierarchy', icon: TreeStructure },
];

export default function HRNavigation({ desk }: { desk: Desk }) {
    const { url } = usePage();
    const [expanded, setExpanded] = useState(true);
    const [hash, setHash] = useState('');
    const base = `/organizations/${desk.organization_id}/hr`;
    const path = url.split(/[?#]/)[0];
    const here = path === base;
    useEffect(() => {
        const sync = () => setHash(window.location.hash.slice(1));
        sync();
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, [url]);

    if (!desk.enabled && !desk.admin) return null;
    const current = here ? hash || 'attendance' : path.slice(base.length + 1);
    return (
        <div className="min-w-0 w-full">
            <button
                type="button"
                className={cn(
                    navItem,
                    navItemIdle,
                    'py-[9px] px-[14px] text-[13.5px] text-left cursor-pointer [&>span]:flex-1 [&>svg:last-child]:text-ink-4 [&>svg:last-child]:[transition:transform_0.18s_var(--ease-out)]',
                )}
                aria-expanded={expanded}
                aria-controls="hr-navigation"
                onClick={() => setExpanded(!expanded)}
            >
                <IdentificationBadge size={18} />
                <span>HR</span>
                <CaretDown size={14} className={expanded ? '' : '[transform:rotate(-90deg)]'} />
            </button>
            <ul
                id="hr-navigation"
                className="list-none mt-[2px] mr-0 mb-[2px] ml-[19px] py-0 pr-0 pl-[9px] border-l border-line-strong max-h-none overflow-visible"
                aria-label="HR"
                hidden={!expanded}
            >
                {!desk.enabled && (
                    <li>
                        <Link
                            href={base}
                            className={cn(
                                navItem,
                                'my-px py-[9px] px-[14px] text-[13px]',
                                here ? navItemActive : navItemIdle,
                            )}
                        >
                            <IdentificationBadge size={15} aria-hidden="true" />{' '}
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap">Set up HR</span>
                        </Link>
                    </li>
                )}
                {desk.enabled &&
                    sections
                        .filter(
                            (section) =>
                                (!adminSections.includes(section.id) || desk.admin) &&
                                (!payrollSections.includes(section.id) || desk.finance) &&
                                (!payrollSections.includes(section.id) || (desk.modules ?? ['payroll']).includes('payroll')),
                        )
                        .map((section) => {
                            const separatePage = ['schedule', 'loans', 'reimbursements', 'hierarchy'].includes(
                                section.id,
                            );
                            const active =
                                (separatePage ? path === base + '/' + section.id : here) && current === section.id;
                            const content = (
                                <>
                                    <section.icon size={15} aria-hidden="true" />{' '}
                                    <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                                        {section.label}
                                    </span>
                                </>
                            );
                            const props = {
                                href: separatePage ? base + '/' + section.id : `${base}#${section.id}`,
                                className: cn(
                                    navItem,
                                    'my-px py-[9px] px-[14px] text-[13px]',
                                    active ? navItemActive : navItemIdle,
                                ),
                                'aria-current': active ? ('page' as const) : undefined,
                            };
                            return (
                                <li key={section.id}>
                                    {here && !separatePage ? (
                                        <a {...props}>{content}</a>
                                    ) : (
                                        <Link {...props}>{content}</Link>
                                    )}
                                </li>
                            );
                        })}
            </ul>
        </div>
    );
}
