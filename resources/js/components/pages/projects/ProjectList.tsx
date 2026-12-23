import { Link } from '@inertiajs/react';
import { FolderSimple } from '@phosphor-icons/react';
import type { Project } from './types';

export default function ProjectList({
    projects,
    teamId,
    onCreate,
}: {
    projects: Project[];
    teamId: number;
    onCreate: () => void;
}) {
    if (projects.length === 0)
        return (
            <div className="ts-empty">
                <FolderSimple size={32} />
                <h2>No projects yet</h2>
                <p>Create your first project to organize your team’s work.</p>
                <button type="button" className="ts-button ts-primary" onClick={onCreate}>
                    Create a project
                </button>
            </div>
        );
    return (
        <div className="ts-table-wrap">
            <table className="ts-table">
                <thead>
                    <tr>
                        <th>Project</th>
                        <th>Created (UTC)</th>
                    </tr>
                </thead>
                <tbody>
                    {projects.map((project) => (
                        <tr key={project.id}>
                            <td>
                                <div className="ts-person">
                                    <span className="ts-team-initial">
                                        <FolderSimple size={19} />
                                    </span>
                                    <div>
                                        <Link
                                            href={`/teams/${teamId}/projects/${project.id}`}
                                            className="ts-project-link"
                                        >
                                            {project.name}
                                        </Link>
                                        {project.description && (
                                            <p className="ts-project-description">{project.description}</p>
                                        )}
                                    </div>
                                </div>
                            </td>
                            <td className="ts-project-date">{project.created_at.slice(0, 10)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
