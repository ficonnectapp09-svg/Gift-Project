import { useEffect, useRef } from 'react';
import { isTokenExpired, tokenStorage } from '../services/apiClient';

export function useRealtimeSync(onEvent: (eventName: string) => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    const token = tokenStorage.getAccess();
    if (!token || isTokenExpired(token)) return;
    const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
    const source = new EventSource(`${base}/realtime/events?token=${encodeURIComponent(token)}`);
    const handler = (e: MessageEvent) => onEventRef.current(e.type);
    source.addEventListener('contribution.verified', handler);
    source.addEventListener('event.updated', handler);
    source.onerror = () => {
      source.close();
    };
    return () => source.close();
  }, []);
}
