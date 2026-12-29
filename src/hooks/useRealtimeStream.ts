import { useCallback, useEffect, useRef, useState } from 'react';
import { simulateNetworkDelay } from '@/src/lib/utils';

export type StreamSource = 'mock' | 'sse';

export interface UseRealtimeStreamOptions<T> {
  /**
   * Dacă este true, datele sunt încărcate din mockData prin simulateNetworkDelay
   * fără a iniția o conexiune SSE reală și fără a falsifica isConnected: true.
   */
  useMock: boolean;
  /** Date inițiale de fallback folosite exclusiv când useMock este true. */
  mockData?: T[];
  /** Endpoint-ul Server-Sent Events (SSE) folosit când useMock este false. */
  endpoint?: string;
  /** Nume opțional pentru evenimente SSE personalizate (implicit: message). */
  eventName?: string;
  /** Întârzierea simulată (ms) în modul mock. */
  delayMs?: number;
  /** Activează sau suspendă temporar abonarea la stream. */
  enabled?: boolean;
  /** Numărul maxim de evenimente păstrate în memorie pentru modul SSE. */
  maxEvents?: number;
}

export interface UseRealtimeStreamResult<T> {
  data: T[];
  latestEvent: T | null;
  isLoading: boolean;
  isConnected: boolean;
  source: StreamSource;
  error: string | null;
  appendLocalEvent: (item: T) => void;
  reconnect: () => void;
  clearError: () => void;
}

export function useRealtimeStream<T>({
  useMock,
  mockData = [],
  endpoint = '/api/sse',
  eventName,
  delayMs = 800,
  enabled = true,
  maxEvents = 100,
}: UseRealtimeStreamOptions<T>): UseRealtimeStreamResult<T> {
  const [data, setData] = useState<T[]>(useMock ? [] : []);
  const [latestEvent, setLatestEvent] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reconnectNonce, setReconnectNonce] = useState<number>(0);

  // Păstrăm ultima referință către mockData pentru a evita bucle inutile de re-încărcare
  const mockDataRef = useRef<T[]>(mockData);
  mockDataRef.current = mockData;

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      setIsConnected(false);
      return;
    }

    if (useMock) {
      let active = true;
      setData([]);
      setLatestEvent(null);
      setIsConnected(false);
      setError(null);
      setIsLoading(true);

      simulateNetworkDelay(delayMs).then(() => {
        if (!active) return;
        const snapshot = mockDataRef.current;
        setData(snapshot);
        setLatestEvent(snapshot.length > 0 ? snapshot[snapshot.length - 1] : null);
        setIsLoading(false);
      });

      return () => {
        active = false;
      };
    }

    if (typeof EventSource === 'undefined') {
      setIsLoading(false);
      setIsConnected(false);
      setError('Browserul curent nu suportă Server-Sent Events (EventSource).');
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsConnected(false);

    const source = new EventSource(endpoint);

    const handlePayload = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as T;
        setLatestEvent(parsed);
        setData((prev) => {
          const next = [...prev, parsed];
          return next.length > maxEvents ? next.slice(next.length - maxEvents) : next;
        });
        setIsLoading(false);
      } catch {
        setError('Eroare la parsarea payload-ului JSON primit prin SSE.');
      }
    };

    source.onopen = () => {
      setIsConnected(true);
      setIsLoading(false);
      setError(null);
    };

    if (eventName) {
      source.addEventListener(eventName, handlePayload as EventListener);
    } else {
      source.onmessage = handlePayload;
    }

    source.onerror = () => {
      setIsConnected(false);
      setIsLoading(false);
      setError(`Conexiunea SSE către ${endpoint} a fost întreruptă.`);
    };

    return () => {
      if (eventName) {
        source.removeEventListener(eventName, handlePayload as EventListener);
      }
      source.close();
      setIsConnected(false);
    };
  }, [useMock, endpoint, eventName, delayMs, enabled, maxEvents, reconnectNonce]);

  const appendLocalEvent = useCallback(
    (item: T) => {
      setLatestEvent(item);
      setData((prev) => {
        const next = [...prev, item];
        return next.length > maxEvents ? next.slice(next.length - maxEvents) : next;
      });
    },
    [maxEvents],
  );

  const reconnect = useCallback(() => {
    setReconnectNonce((n) => n + 1);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    data,
    latestEvent,
    isLoading,
    isConnected,
    source: useMock ? 'mock' : 'sse',
    error,
    appendLocalEvent,
    reconnect,
    clearError,
  };
}
