import { Link, usePage } from '@inertiajs/react';
import { CaretDown, ChartBar, ListBullets, Wallet } from '@phosphor-icons/react';
import { useState } from 'react';
import { navItem, navItemActive, navItemIdle } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Team } from '@/types/teams';

export default function ExpenseNavigation({ team }: { team: Team }) {
    const path = usePage().url.split('?')[0];
    const [expanded, setExpanded] = useState(true);
    const links = [
        { href: `/teams/${team.id}/transaction-overview`, label: 'Overview', icon: ChartBar },
        { href: `/teams/${team.id}/transactions`, label: 'Transactions', icon: ListBullets },
    ];
    return (
        <div className="w-full min-w-0">
            <button
                type="button"
                className={cn(
                    navItem,
                    navItemIdle,
                    'cursor-pointer px-[14px] py-[9px] text-left text-[13.5px] [&>span]:flex-1 [&>svg:last-child]:text-ink-4 [&>svg:last-child]:[transition:transform_0.18s_var(--ease-out)]',
                )}
                aria-expanded={expanded}
                aria-controls={`expense-navigation-${team.id}`}
                onClick={() => setExpanded(!expanded)}
            >
                <Wallet size={18} />
                <span>Expenses</span>
                <CaretDown size={14} className={expanded ? '' : '[transform:rotate(-90deg)]'} />
            </button>
            <ul
                id={`expense-navigation-${team.id}`}
                className="mt-[2px] mr-0 mb-[2px] ml-[19px] list-none border-l border-line-strong py-0 pr-0 pl-[9px]"
                aria-label="Expenses"
                hidden={!expanded}
            >
                {links.map((link) => (
                    <li key={link.href}>
                        <Link
                            href={link.href}
                            className={cn(
                                navItem,
                                'my-px px-[14px] py-[9px] text-[13px]',
                                path === link.href ? navItemActive : navItemIdle,
                            )}
                            aria-current={path === link.href ? 'page' : undefined}
                        >
                            <link.icon size={15} aria-hidden="true" />{' '}
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap">{link.label}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
