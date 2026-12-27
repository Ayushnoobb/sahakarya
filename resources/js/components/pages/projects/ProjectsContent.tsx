import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Plus } from '@phosphor-icons/react';
import CreateProjectForm from './CreateProjectForm';
import ProjectList from './ProjectList';
import type { ProjectsProps } from './types';
export type { ProjectsProps } from './types';

export default function ProjectsContent({
    team,
    projects,
    progress,
    total,
    currentPage,
    nextPageUrl,
    previousPageUrl,
}: ProjectsProps) {
    const [creating, setCreating] = useState(false);
    return (
        <>
            <div className="ts-page-heading">
                <div>
                    <p className="sk-eyebrow">{team.name}</p>
                    <h1>Projects</h1>
                    <p>Organize the work your team does together.</p>
                </div>
                <button
                    type="button"
                    className="ts-button ts-primary"
                    aria-expanded={creating}
                    aria-controls="create-project"
                    onClick={() => setCreating(!creating)}
                >
                    <Plus size={17} />
                    New project
                </button>
            </div>
            {creating && <CreateProjectForm teamId={team.id} teamName={team.name} onClose={() => setCreating(false)} />}
            <div className="ts-list-toolbar">
                <span className="ts-caption">
                    {total} {total === 1 ? 'project' : 'projects'} in {team.name}
                </span>
            </div>
            <ProjectList
                teamId={team.id}
                projects={projects ?? []}
                progress={progress ?? []}
                onCreate={() => setCreating(true)}
            />
            {(nextPageUrl || previousPageUrl) && (
                <nav className="ts-project-pagination" aria-label="Project pages">
                    {previousPageUrl && (
                        <Link href={previousPageUrl} className="ts-button">
                            Previous
                        </Link>
                    )}
                    <span className="ts-caption">Page {currentPage}</span>
                    {nextPageUrl && (
                        <Link href={nextPageUrl} className="ts-button">
                            Next
                        </Link>
                    )}
                </nav>
            )}
        </>
    );
}
