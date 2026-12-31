import type { Team } from '@/types/teams';
import type { Project } from './types';

export const taskStatuses = [
    { value: 'todo', label: 'To do', color: '#64748B' },
    { value: 'in_progress', label: 'In progress', color: '#6366F1' },
    { value: 'in_review', label: 'In review', color: '#A855F7' },
    { value: 'completed', label: 'Completed', color: '#22C55E' },
    { value: 'pending', label: 'Pending', color: '#F59E0B' },
    { value: 'blocked', label: 'Blocked', color: '#EF4444' },
] as const;
export type TaskStatus = (typeof taskStatuses)[number]['value'];
export type Category = { id: number; name: string; color: string };
export type Task = {
    assignee_id: number | null;
    assignee_ids: string;
    assignee?: { id: number; name: string; avatar_url?: string | null };
    reported_by: string;
    priority: string;
    due_date: string | null;
    images: { id: number }[];
    category_id: number | null;
    id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    created_at: string;
    tags: string;
};
export type ProjectTasksProps = {
    team: Team;
    project: Project;
    tasks: Task[];
    categories: Category[];
    assignees: { id: number; name: string }[];
    tags: string[];
    reporters: string[];
};
