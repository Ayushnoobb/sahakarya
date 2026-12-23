import { Head } from '@inertiajs/react';
import TeamLayout from '@/layouts/TeamLayout';
import ChatContent, { type ChatProps } from '@/components/pages/chat/ChatContent';

export default function Chat(props: ChatProps) {
    return (
        <TeamLayout teamId={props.team.id}>
            <Head title={`${props.room.name} · Sahakarya`} />
            <ChatContent key={props.room.id} {...props} />
        </TeamLayout>
    );
}
