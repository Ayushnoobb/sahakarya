import type { Team } from '@/types/teams';

export type Project = { id: number; name: string; description: string | null; created_at: string };
export type ProjectProgress = { project_id: number; total: number; completed: number };
export type ProjectsProps = {
    team: Team;
    projects: Project[];
    progress: ProjectProgress[];
    total: number;
    currentPage: number;
    nextPageUrl: string | null;
    previousPageUrl: string | null;
};
