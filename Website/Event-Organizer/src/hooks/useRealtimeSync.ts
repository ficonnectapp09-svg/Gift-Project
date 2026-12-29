import { useEffect } from 'react';

export function useRealtimeSync(onEvent: (eventName: string) => void) {
  useEffect(() => {
    const token = sessionStorage.getItem('organizer_access_token') || localStorage.getItem('organizer_access_token');
    if (!token) return;
    const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
    const source = new EventSource(`${base}/realtime/events?token=${encodeURIComponent(token)}`);
    const handler = (e: MessageEvent) => onEvent(e.type);
    source.addEventListener('contribution.verified', handler);
    source.addEventListener('event.updated', handler);
    return () => source.close();
  }, [onEvent]);
}
