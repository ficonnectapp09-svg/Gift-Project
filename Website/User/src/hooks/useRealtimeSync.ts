import { useEffect, useRef } from 'react';

function isJwtExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
}

export function useRealtimeSync(enabled: boolean, onEvent: (eventName: string) => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled) return;
    const token = localStorage.getItem('user_web_token');
    if (!token || isJwtExpired(token)) return;

    const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
    const url = `${base}/realtime/events?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);

    const handler = (e: MessageEvent) => {
      onEventRef.current(e.type);
    };

    source.addEventListener('contribution.verified', handler);
    source.addEventListener('event.updated', handler);
    source.addEventListener('notification.created', handler);
    source.onerror = () => {
      source.close();
    };

    return () => {
      source.close();
    };
  }, [enabled]);
}
