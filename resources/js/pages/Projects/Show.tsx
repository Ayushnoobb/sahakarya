import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import ProjectTasksContent, { type ProjectTasksProps } from '@/components/pages/projects/ProjectTasksContent';

export default function Project(props: ProjectTasksProps) {
    return (
        <TeamLayout teamId={props.team.id} fullWidth>
            <Head title={`${props.project.name} · Sahakarya`} />
            <ProjectTasksContent key={props.project.id} {...props} />
        </TeamLayout>
    );
}
