import { Link, usePage } from '@inertiajs/react';
import { CaretDown, FolderSimple, Plus, SquaresFour } from '@phosphor-icons/react';
import { useState } from 'react';
import { hueStyle } from '@/lib/people';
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
        <div className="ts-project-navigation">
            <button
                type="button"
                className="ts-project-nav-toggle"
                aria-expanded={expanded}
                aria-controls={`project-navigation-${team.id}`}
                onClick={() => setExpanded(!expanded)}
            >
                <FolderSimple size={18} />
                <span>Projects</span>
                <CaretDown size={14} className={expanded ? '' : 'is-collapsed'} />
            </button>
            <ul
                id={`project-navigation-${team.id}`}
                className="ts-project-nav-children"
                aria-label="Projects"
                hidden={!expanded}
            >
                <li>
                    <Link
                        href={base}
                        className={path === base ? 'is-active' : ''}
                        aria-current={path === base ? 'page' : undefined}
                    >
                        <SquaresFour size={15} aria-hidden="true" /> <span>All projects</span>
                    </Link>
                </li>
                {projects.map((project) => (
                    <li key={project.id}>
                        <Link
                            href={`${base}/${project.id}`}
                            className={path === `${base}/${project.id}` ? 'is-active' : ''}
                            aria-current={path === `${base}/${project.id}` ? 'page' : undefined}
                            title={project.name}
                        >
                            <span className="ts-project-nav-dot" style={hueStyle(project.name)} aria-hidden="true" />{' '}
                            <span>{project.name}</span>
                        </Link>
                    </li>
                ))}
                <li>
                    <button type="button" className="ts-project-nav-create" onClick={() => setCreating(true)}>
                        <Plus size={14} />
                        New project
                    </button>
                </li>
            </ul>
            {creating && <CreateProjectForm teamId={team.id} teamName={team.name} onClose={() => setCreating(false)} />}
        </div>
    );
}
