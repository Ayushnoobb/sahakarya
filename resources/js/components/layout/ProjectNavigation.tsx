import { Link, usePage } from '@inertiajs/react';
import { CaretDown, FolderSimple, Plus, SquaresFour } from '@phosphor-icons/react';
import { useState } from 'react';
import { hueStyle } from '@/lib/people';
import { navItem, navItemActive, navItemIdle } from '@/lib/ui';
import { cn } from '@/lib/utils';
import CreateProjectForm from '@/components/pages/projects/CreateProjectForm';
import type { Team, TeamPageProps } from '@/types/teams';

export default function ProjectNavigation({ team }: { team: Team }) {
    const {
        props: { navigationProjects = [] },
        url,
    } = usePage<TeamPageProps>();
    const [expanded, setExpanded] = useState(true);
    const [creating, setCreating] = useState(false);
    const path = url.split('?')[0];
    const base = `/teams/${team.id}/projects`;
    const projects = (navigationProjects ?? []).filter((project) => project.team_id === team.id);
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
                aria-controls={`project-navigation-${team.id}`}
                onClick={() => setExpanded(!expanded)}
            >
                <FolderSimple size={18} />
                <span>Projects</span>
                <CaretDown size={14} className={expanded ? '' : '[transform:rotate(-90deg)]'} />
            </button>
            <ul
                id={`project-navigation-${team.id}`}
                className="list-none mt-[2px] mr-0 mb-[2px] ml-[19px] py-0 pr-0 pl-[9px] border-l border-line-strong max-h-none overflow-visible"
                aria-label="Projects"
                hidden={!expanded}
            >
                <li>
                    <Link
                        href={base}
                        className={cn(
                            navItem,
                            'my-px py-[9px] px-[14px] text-[13px]',
                            path === base ? navItemActive : navItemIdle,
                        )}
                        aria-current={path === base ? 'page' : undefined}
                    >
                        <SquaresFour size={15} aria-hidden="true" />{' '}
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap">All projects</span>
                    </Link>
                </li>
                {projects.map((project) => (
                    <li key={project.id}>
                        <Link
                            href={`${base}/${project.id}`}
                            className={cn(
                                navItem,
                                'my-px py-[9px] px-[14px] text-[13px]',
                                path === `${base}/${project.id}` ? navItemActive : navItemIdle,
                            )}
                            aria-current={path === `${base}/${project.id}` ? 'page' : undefined}
                            title={project.name}
                        >
                            <span
                                className={cn(
                                    'shrink-0 w-2 h-2 rounded-[3px] bg-[oklch(0.66_0.17_var(--h,280))]',
                                    path === `${base}/${project.id}` &&
                                        'shadow-[0_0_0_3px_oklch(0.66_0.17_var(--h,280)/0.22)]',
                                )}
                                style={hueStyle(project.name)}
                                aria-hidden="true"
                            />{' '}
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap">{project.name}</span>
                        </Link>
                    </li>
                ))}
                <li>
                    <button
                        type="button"
                        className={cn(
                            navItem,
                            'my-px py-[6px] px-[9px] text-ink-3 text-[13px] text-left cursor-pointer hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-ink [&>svg]:shrink [.is-guest_&]:hidden',
                        )}
                        onClick={() => setCreating(true)}
                    >
                        <Plus size={14} />
                        New project
                    </button>
                </li>
            </ul>
            {creating && <CreateProjectForm teamId={team.id} teamName={team.name} onClose={() => setCreating(false)} />}
        </div>
    );
}
