import { useCalendar } from '@/lib/calendar';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, FolderSimple } from '@phosphor-icons/react';
import ProgressBar from '@/components/ui/ProgressBar';
import { shortDate, useTimeZone } from '@/lib/dates';
import { hueStyle } from '@/lib/people';
import { button, buttonPrimary, empty, projectGlyph } from '@/lib/ui';
import { cn } from '@/lib/utils';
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
    const calendar = useCalendar();
    const timeZone = useTimeZone();
    if (projects.length === 0)
        return (
            <div className={cn(empty, 'rounded-[16px] border-[1.5px] border-dashed border-line-strong py-16')}>
                <FolderSimple size={32} />
                <h2>No projects yet</h2>
                <p>Create your first project to organize your team’s work.</p>
                <button type="button" className={cn(button, buttonPrimary, 'mt-[10px]')} onClick={onCreate}>
                    Create a project
                </button>
            </div>
        );
    return (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-[14px] p-0">
            {projects.map((project) => {
                const counts = progress.find((item) => item.project_id === project.id);
                const total = counts?.total ?? 0;
                const completed = counts?.completed ?? 0;
                return (
                    <li key={project.id}>
                        <Link
                            href={`/teams/${teamId}/projects/${project.id}`}
                            className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-surface p-5 shadow-(--shadow-sm) [transition:transform_0.22s_var(--ease-out),box-shadow_0.22s,border-color_0.22s] before:pointer-events-none before:absolute before:inset-[0_0_auto] before:h-[120px] before:bg-[radial-gradient(100%_100%_at_0%_0%,oklch(0.78_0.15_var(--h,280)/0.34),transparent_72%)] before:content-[''] hover:[transform:translateY(-3px)] hover:border-[oklch(0.7_0.12_var(--h,280)/0.6)] hover:shadow-(--shadow-md) [:root[data-theme='dark']_&]:before:h-[90px] [:root[data-theme='dark']_&]:before:bg-[radial-gradient(90%_100%_at_0%_0%,oklch(0.7_0.16_var(--h,280)/0.16),transparent_70%)]"
                            style={hueStyle(project.name)}
                        >
                            <span className="mb-4 flex items-center justify-between">
                                <span className={projectGlyph}>
                                    <FolderSimple size={19} weight="fill" />
                                </span>
                                <ArrowUpRight
                                    size={17}
                                    className="shrink-0 [transform:translateX(-4px)] text-ink-4 opacity-0 [transition:opacity_0.15s,transform_0.15s] group-hover:[transform:none] group-hover:opacity-100 group-focus-visible:[transform:none] group-focus-visible:opacity-100"
                                    aria-hidden="true"
                                />
                            </span>
                            <strong className="text-[16px] font-[650] tracking-[-0.2px] [overflow-wrap:anywhere]">
                                {project.name}
                            </strong>
                            <p className="mt-[6px] mb-[18px] line-clamp-2 min-h-10 flex-1 text-[13px] leading-[1.55] text-ink-3">
                                {project.description || 'No description yet.'}
                            </p>
                            <ProgressBar value={completed} total={total} label={`${project.name} progress`} />
                            <span className="mt-[10px] flex justify-between gap-[10px] text-[12px] text-ink-3">
                                <span>{total ? `${completed} of ${total} done` : 'No tasks yet'}</span>
                                <time dateTime={project.created_at} suppressHydrationWarning>
                                    {shortDate(project.created_at, timeZone, calendar)}
                                </time>
                            </span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
