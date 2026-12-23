import { configureEcho } from '@laravel/echo-react';
import axios from 'axios';

configureEcho({
    broadcaster: 'reverb',
    namespace: false,
    ...(import.meta.env.VITE_REVERB_SAME_ORIGIN === 'true' && typeof window !== 'undefined'
        ? {
              wsHost: window.location.hostname,
              wsPort: Number(window.location.port || 80),
              wssPort: Number(window.location.port || 443),
              forceTLS: window.location.protocol === 'https:',
              wsPath: '/reverb',
          }
        : {}),
    authorizer: (channel: { name: string }) => ({
        authorize: (
            socketId: string,
            callback: (error: Error | null, data: { auth: string; channel_data?: string } | null) => void,
        ) => {
            axios
                .post('/broadcasting/auth', { socket_id: socketId, channel_name: channel.name })
                .then(({ data }) => callback(null, data))
                .catch((error: Error) => callback(error, null));
        },
    }),
});
