import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Plus } from '@phosphor-icons/react';
import { button, buttonPrimary, caption, eyebrow, listToolbar, pageHeading } from '@/lib/ui';
import { cn } from '@/lib/utils';
import CreateProjectForm from './CreateProjectForm';
import ProjectList from './ProjectList';
import type { ProjectsProps } from './types';
export type { ProjectsProps } from './types';

// pageHeading styles every paragraph inside it; the eyebrow keeps its own look.
const eyebrowInHeading = '[&_p:first-child]:mt-0 [&_p:first-child]:text-[11.5px] [&_p:first-child]:text-brand-ink';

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
            <div className={cn(pageHeading, eyebrowInHeading)}>
                <div>
                    <p className={eyebrow}>{team.name}</p>
                    <h1>Projects</h1>
                    <p>Organize the work your team does together.</p>
                </div>
                <button
                    type="button"
                    className={cn(button, buttonPrimary, 'max-[760px]:text-[11px] [.is-guest_&]:hidden!')}
                    aria-expanded={creating}
                    aria-controls="create-project"
                    onClick={() => setCreating(!creating)}
                >
                    <Plus size={17} />
                    New project
                </button>
            </div>
            {creating && <CreateProjectForm teamId={team.id} teamName={team.name} onClose={() => setCreating(false)} />}
            <div className={cn(listToolbar, 'mt-0')}>
                <span className={cn(caption, 'max-[760px]:text-[11px]')}>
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
                <nav className="mt-[22px] flex items-center justify-end gap-[14px]" aria-label="Project pages">
                    {previousPageUrl && (
                        <Link href={previousPageUrl} className={button}>
                            Previous
                        </Link>
                    )}
                    <span className={caption}>Page {currentPage}</span>
                    {nextPageUrl && (
                        <Link href={nextPageUrl} className={button}>
                            Next
                        </Link>
                    )}
                </nav>
            )}
        </>
    );
}
