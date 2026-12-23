import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import ProjectsContent, { type ProjectsProps } from '@/components/pages/projects/ProjectsContent';

export default function Projects(props: ProjectsProps) {
    return (
        <TeamLayout teamId={props.team.id}>
            <Head title={`Projects · ${props.team.name}`} />
            <ProjectsContent {...props} />
        </TeamLayout>
    );
}
