import { useEffect, useRef } from 'react';

export function useRealtimeSync(onEvent: (eventName: string) => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    const token =
      localStorage.getItem('moi_super_admin_access_token') ||
      sessionStorage.getItem('moi_super_admin_access_token');
    if (!token) return;
    const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
    const source = new EventSource(`${base}/realtime/events?token=${encodeURIComponent(token)}`);
    const handler = (e: MessageEvent) => onEventRef.current(e.type);
    source.addEventListener('contribution.verified', handler);
    source.addEventListener('event.updated', handler);
    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED) source.close();
    };
    return () => source.close();
  }, []);
}
