export type Team = { id: number; name: string; owner_id: number };
export type TeamPageProps = {
    auth?: { id: number; name: string; email: string };
    teams?: Team[];
    navigationProjects?: { id: number; team_id: number; name: string }[];
    chatRooms?: { id: number; team_id: number; name: string; kind: string; unread_count: number }[];
    chatMembers?: { id: number; team_id: number; name: string }[];
    invitation?: { email: string; teamName: string };
    [key: string]: unknown;
};
