import type { Team } from '@/types/teams';
export type ChatMessage = {
    id: number;
    chat_room_id: number;
    user_id: number;
    body: string;
    client_id: string;
    file_name?: string | null;
    file_size?: number | null;
    created_at: string;
    user: { id: number; name: string };
};
export type ChatProps = {
    team: Team;
    room: { id: number; name: string; kind: string; memberCount: number; members: ChatMember[] };
    messages: ChatMessage[];
    hasOlder: boolean;
};
export type ChatMember = { id: number; name: string };
