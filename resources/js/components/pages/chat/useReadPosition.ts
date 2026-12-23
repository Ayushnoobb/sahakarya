import axios from 'axios';
import { useEffect, useRef } from 'react';

export default function useReadPosition(base: string, latest: number) {
    const acknowledged = useRef(0);
    useEffect(() => {
        let pending = false;
        const mark = async () => {
            if (
                document.visibilityState !== 'visible' ||
                !document.hasFocus() ||
                !latest ||
                latest <= acknowledged.current ||
                pending
            )
                return;
            pending = true;
            try {
                await axios.post(`${base}/read`, { message_id: latest });
                acknowledged.current = Math.max(acknowledged.current, latest);
                window.dispatchEvent(new Event('chat:read'));
            } catch {
                // Keep the unread marker until the server acknowledges it.
            } finally {
                pending = false;
            }
        };
        void mark();
        window.addEventListener('focus', mark);
        document.addEventListener('visibilitychange', mark);
        const retry = window.setInterval(mark, 15000);
        return () => {
            window.clearInterval(retry);
            window.removeEventListener('focus', mark);
            document.removeEventListener('visibilitychange', mark);
        };
    }, [base, latest]);
}
