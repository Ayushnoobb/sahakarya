import { Link } from '@inertiajs/react';
import { ArrowUpRight, FolderSimple } from '@phosphor-icons/react';
import ProgressBar from '@/components/ui/ProgressBar';
import { shortDate, useTimeZone } from '@/lib/dates';
import { hueStyle } from '@/lib/people';
import type { Project, ProjectProgress } from './types';

export default function ProjectList({
    projects,
    progress,
    teamId,
    onCreate,
}: {
    projects: Project[];
    progress: ProjectProgress[];
    teamId: number;
    onCreate: () => void;
}) {
    const timeZone = useTimeZone();
    if (projects.length === 0)
        return (
            <div className="ts-empty sk-empty-card">
                <FolderSimple size={32} />
                <h2>No projects yet</h2>
                <p>Create your first project to organize your team’s work.</p>
                <button type="button" className="ts-button ts-primary" onClick={onCreate}>
                    Create a project
                </button>
            </div>
        );
    return (
        <ul className="sk-project-grid">
            {projects.map((project) => {
                const counts = progress.find((item) => item.project_id === project.id);
                const total = counts?.total ?? 0;
                const completed = counts?.completed ?? 0;
                return (
                    <li key={project.id}>
                        <Link
                            href={`/teams/${teamId}/projects/${project.id}`}
                            className="sk-project-card"
                            style={hueStyle(project.name)}
                        >
                            <span className="sk-project-card-top">
                                <span className="sk-project-glyph">
                                    <FolderSimple size={19} weight="fill" />
                                </span>
                                <ArrowUpRight size={17} className="sk-row-arrow" aria-hidden="true" />
                            </span>
                            <strong>{project.name}</strong>
                            <p>{project.description || 'No description yet.'}</p>
                            <ProgressBar value={completed} total={total} label={`${project.name} progress`} />
                            <span className="sk-project-card-meta">
                                <span>{total ? `${completed} of ${total} done` : 'No tasks yet'}</span>
                                <time dateTime={project.created_at} suppressHydrationWarning>
                                    {shortDate(project.created_at, timeZone)}
                                </time>
                            </span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
