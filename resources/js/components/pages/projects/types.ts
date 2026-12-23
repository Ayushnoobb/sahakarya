import type { Team } from '@/types/teams';

export type Project = { id: number; name: string; description: string | null; created_at: string };
export type ProjectsProps = {
    team: Team;
    projects: Project[];
    total: number;
    currentPage: number;
    nextPageUrl: string | null;
    previousPageUrl: string | null;
};
