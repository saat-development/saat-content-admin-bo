'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';

import { getAccessToken } from '@/lib/auth/token-storage';
import { refreshAccessToken } from '@/lib/auth/session';

import type { AnalyticsProject } from '../types';

type RealtimeConnectionStatus = 'connecting' | 'connected' | 'disconnected';

interface AnalyticsUpdatedPayload {
  project: AnalyticsProject;
  eventType: string;
  pagePath: string | null;
  createdAt: string;
}

type SubscribeAck = { ok: true; room: string } | { ok: false; error: string };

const REALTIME_NAMESPACE = '/realtime';

/** How long to wait after the last analytics:updated event before refetching, so a burst of events triggers one refetch instead of one per event. */
const UPDATE_COALESCE_MS = 2500;

/**
 * Upper bound on how long a refetch can be deferred while events keep
 * arriving. Without this, a stream of events more frequent than
 * UPDATE_COALESCE_MS would keep resetting the debounce timer forever and
 * the dashboard would never refetch despite continuous live traffic.
 */
const UPDATE_MAX_WAIT_MS = 8000;

export function useRealtimeAnalytics(project: AnalyticsProject): {
  status: RealtimeConnectionStatus;
} {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RealtimeConnectionStatus>('connecting');
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
    let cancelled = false;
    let coalesceTimer: ReturnType<typeof setTimeout> | null = null;
    let maxWaitTimer: ReturnType<typeof setTimeout> | null = null;

    function runInvalidate(): void {
      if (coalesceTimer) {
        clearTimeout(coalesceTimer);
        coalesceTimer = null;
      }

      if (maxWaitTimer) {
        clearTimeout(maxWaitTimer);
        maxWaitTimer = null;
      }

      void queryClient.invalidateQueries({
        queryKey: ['analytics', 'dashboard', project],
      });
    }

    const socket = io(`${baseUrl}${REALTIME_NAMESPACE}`, {
      auth: (callback) => callback({ token: getAccessToken() }),
      transports: ['websocket'],
    });

    socketRef.current = socket;

    queueMicrotask(() => setStatus('connecting'));

    function subscribe(): void {
      socket.emit('analytics:subscribe', { project }, (ack: SubscribeAck) => {
        if (ack?.ok) {
          setStatus('connected');
        } else {
          setStatus('disconnected');
        }
      });
    }

    async function recoverFromAuthFailure(): Promise<void> {
      const outcome = await refreshAccessToken();

      if (cancelled) return;

      if (outcome === 'refreshed') {
        socket.connect();
      } else {
        setStatus('disconnected');
        socket.disconnect();
      }
    }

    socket.on('connect', subscribe);

    socket.on('disconnect', (reason: string) => {
      setStatus('disconnected');

      if (reason === 'io server disconnect') {
        void recoverFromAuthFailure();
      }
    });

    socket.on('connect_error', () => {
      setStatus('disconnected');
    });

    socket.on('analytics:updated', (payload: AnalyticsUpdatedPayload) => {
      if (payload?.project !== project) return;

      if (coalesceTimer) {
        clearTimeout(coalesceTimer);
      }

      coalesceTimer = setTimeout(runInvalidate, UPDATE_COALESCE_MS);

      // Started once per burst (not reset per event) so a continuous stream
      // of events still forces a refetch at least this often, instead of
      // the debounce timer above being pushed back indefinitely.
      if (!maxWaitTimer) {
        maxWaitTimer = setTimeout(runInvalidate, UPDATE_MAX_WAIT_MS);
      }
    });

    return () => {
      cancelled = true;

      if (coalesceTimer) {
        clearTimeout(coalesceTimer);
      }

      if (maxWaitTimer) {
        clearTimeout(maxWaitTimer);
      }

      socket.emit('analytics:unsubscribe', { project });
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [project, queryClient]);

  return { status };
}
