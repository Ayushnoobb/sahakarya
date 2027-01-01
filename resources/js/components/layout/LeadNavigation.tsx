import { Link, usePage } from '@inertiajs/react';
import { CaretDown, Handshake, SlidersHorizontal } from '@phosphor-icons/react';
import { useState } from 'react';
import { hueStyle } from '@/lib/people';
import { navItem, navItemActive, navItemIdle } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { Team, TeamPageProps } from '@/types/teams';

export default function LeadNavigation({ team }: { team: Team }) {
    const {
        props: { navigationLeadStages = [] },
        url,
    } = usePage<TeamPageProps>();
    const [expanded, setExpanded] = useState(true);
    const base = `/teams/${team.id}/leads`;
    const path = url.split('?')[0];
    const stages = (navigationLeadStages ?? []).filter((stage) => stage.team_id === team.id);
    const current = Number(/^\/teams\/\d+\/lead-stages\/(\d+)$/.exec(path)?.[1]) || undefined;
    const item = 'my-px py-[9px] px-[14px] text-[13px]';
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
                aria-controls={`lead-navigation-${team.id}`}
                onClick={() => setExpanded(!expanded)}
            >
                <Handshake size={18} />
                <span>Leads</span>
                <CaretDown size={14} className={expanded ? '' : '[transform:rotate(-90deg)]'} />
            </button>
            <ul
                id={`lead-navigation-${team.id}`}
                className="mt-[2px] mr-0 mb-[2px] ml-[19px] list-none border-l border-line-strong py-0 pr-0 pl-[9px]"
                aria-label="Lead stages"
                hidden={!expanded}
            >
                {stages.length === 0 && (
                    <li>
                        <Link
                            href={base}
                            className={cn(navItem, item, path.startsWith(base) ? navItemActive : navItemIdle)}
                            aria-current={path === base ? 'page' : undefined}
                        >
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap">Open the pipeline</span>
                        </Link>
                    </li>
                )}
                {stages.map((stage) => (
                    <li key={stage.id}>
                        <Link
                            href={`/teams/${team.id}/lead-stages/${stage.id}`}
                            className={cn(navItem, item, current === stage.id ? navItemActive : navItemIdle)}
                            aria-current={current === stage.id ? 'page' : undefined}
                            title={stage.name}
                        >
                            <span
                                className={cn(
                                    'h-2 w-2 shrink-0 rounded-full bg-[oklch(0.66_0.17_var(--h,280))]',
                                    current === stage.id && 'shadow-[0_0_0_3px_oklch(0.66_0.17_var(--h,280)/0.22)]',
                                )}
                                style={hueStyle(stage.name)}
                                aria-hidden="true"
                            />{' '}
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap">{stage.name}</span>
                        </Link>
                    </li>
                ))}
                <li>
                    <Link
                        href={`/teams/${team.id}/lead-fields`}
                        className={cn(navItem, item, path.endsWith('/lead-fields') ? navItemActive : navItemIdle)}
                        aria-current={path.endsWith('/lead-fields') ? 'page' : undefined}
                    >
                        <SlidersHorizontal size={14} className="shrink-0" aria-hidden="true" />
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap">Fields</span>
                    </Link>
                </li>
            </ul>
        </div>
    );
}
