import './lib/chatSocket';
import '../css/app.css';
import FlashToast from '@/components/feedback/FlashToast';
import { createInertiaApp } from '@inertiajs/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

function Providers({ children, initialMessage }: { children: ReactNode; initialMessage?: unknown }) {
    const [queryClient] = useState(() => new QueryClient());

    return (
        <QueryClientProvider client={queryClient}>
            {children}
            <FlashToast initialMessage={initialMessage} />
        </QueryClientProvider>
    );
}

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
    withApp: (app, { page }) => <Providers initialMessage={page.flash?.status}>{app}</Providers>,
});
