import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { io } from 'socket.io-client';

import { useRealtimeAnalytics } from './use-realtime-analytics';

type Listener = (...args: unknown[]) => void;
type SubscribeAck = { ok: true; room: string } | { ok: false; error: string };

class FakeSocket {
  listeners = new Map<string, Listener[]>();
  emitted: { event: string; args: unknown[] }[] = [];
  disconnected = false;
  disconnectCallCount = 0;
  connectCallCount = 0;
  subscribeAck: SubscribeAck = { ok: true, room: 'analytics:WATER' };

  on(event: string, listener: Listener): this {
    const existing = this.listeners.get(event) ?? [];
    existing.push(listener);
    this.listeners.set(event, existing);
    return this;
  }

  emit(event: string, ...args: unknown[]): boolean {
    this.emitted.push({ event, args });

    if (event === 'analytics:subscribe') {
      const ack = args[args.length - 1];
      if (typeof ack === 'function') {
        (ack as (a: SubscribeAck) => void)(this.subscribeAck);
      }
    }

    return true;
  }

  removeAllListeners(): this {
    this.listeners.clear();
    return this;
  }

  disconnect(): this {
    this.disconnected = true;
    this.disconnectCallCount += 1;
    return this;
  }

  connect(): this {
    this.connectCallCount += 1;
    this.disconnected = false;
    return this;
  }

  trigger(event: string, ...args: unknown[]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener(...args);
    }
  }
}

const createdSockets: FakeSocket[] = [];

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => {
    const socket = new FakeSocket();
    createdSockets.push(socket);
    return socket;
  }),
}));

vi.mock('@/lib/auth/token-storage', () => ({
  getAccessToken: vi.fn(() => 'fake-access-token'),
}));

const { refreshAccessTokenMock } = vi.hoisted(() => ({
  refreshAccessTokenMock: vi.fn(),
}));

vi.mock('@/lib/auth/session', () => ({
  refreshAccessToken: refreshAccessTokenMock,
}));

function latestSocket(): FakeSocket {
  const socket = createdSockets[createdSockets.length - 1];
  if (!socket) throw new Error('No socket was created');
  return socket;
}

function renderWithClient(project: 'WATER' | 'WASH') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  const view = renderHook(
    ({ project: p }: { project: 'WATER' | 'WASH' }) => useRealtimeAnalytics(p),
    {
      initialProps: { project },
      wrapper,
    },
  );

  return { ...view, invalidateSpy };
}

beforeEach(() => {
  createdSockets.length = 0;
  refreshAccessTokenMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('useRealtimeAnalytics', () => {
  it('strips a trailing slash from NEXT_PUBLIC_API_URL so the namespace stays "/realtime" (Codex finding: double-slash URL)', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001/');

    renderWithClient('WATER');

    expect(io).toHaveBeenCalledWith('http://localhost:3001/realtime', expect.anything());
  });

  it('connects and subscribes to the project room on mount', () => {
    renderWithClient('WATER');

    const socket = latestSocket();
    act(() => socket.trigger('connect'));

    const subscribeCall = socket.emitted.find((call) => call.event === 'analytics:subscribe');
    expect(subscribeCall?.args[0]).toEqual({ project: 'WATER' });
  });

  it('reports connected status once the subscribe ack succeeds', async () => {
    const { result } = renderWithClient('WATER');

    const socket = latestSocket();
    act(() => socket.trigger('connect'));

    await waitFor(() => expect(result.current.status).toBe('connected'));
  });

  it('unsubscribes and disconnects the socket on unmount', () => {
    const { unmount } = renderWithClient('WATER');

    const socket = latestSocket();
    act(() => socket.trigger('connect'));

    unmount();

    const unsubscribeCall = socket.emitted.find((call) => call.event === 'analytics:unsubscribe');
    expect(unsubscribeCall?.args[0]).toEqual({ project: 'WATER' });
    expect(socket.disconnected).toBe(true);
  });

  it('invalidates the analytics dashboard query for this project when analytics:updated fires', async () => {
    vi.useFakeTimers();
    const { invalidateSpy } = renderWithClient('WATER');

    const socket = latestSocket();
    act(() => socket.trigger('connect'));
    act(() =>
      socket.trigger('analytics:updated', {
        project: 'WATER',
        eventType: 'PAGE_VIEW',
        pagePath: '/home',
        createdAt: new Date().toISOString(),
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['analytics', 'dashboard', 'WATER'],
    });
  });

  it('ignores analytics:updated events for a different project', async () => {
    vi.useFakeTimers();
    const { invalidateSpy } = renderWithClient('WATER');

    const socket = latestSocket();
    act(() => socket.trigger('connect'));
    act(() =>
      socket.trigger('analytics:updated', {
        project: 'WASH',
        eventType: 'PAGE_VIEW',
        pagePath: '/home',
        createdAt: new Date().toISOString(),
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it('marks the connection as disconnected when the socket disconnects', async () => {
    const { result } = renderWithClient('WATER');

    const socket = latestSocket();
    act(() => socket.trigger('connect'));
    await waitFor(() => expect(result.current.status).toBe('connected'));

    act(() => socket.trigger('disconnect', 'transport close'));

    await waitFor(() => expect(result.current.status).toBe('disconnected'));
  });

  it('tears down the old socket and opens a fresh one on rapid project switches without leaking', () => {
    const { rerender, unmount } = renderWithClient('WATER');

    const firstSocket = latestSocket();
    act(() => firstSocket.trigger('connect'));

    act(() => rerender({ project: 'WASH' }));
    act(() => rerender({ project: 'WATER' }));
    act(() => rerender({ project: 'WASH' }));

    expect(createdSockets).toHaveLength(4);

    for (const socket of createdSockets.slice(0, -1)) {
      expect(socket.disconnected).toBe(true);
    }

    const lastSocket = latestSocket();
    expect(lastSocket.disconnected).toBe(false);

    unmount();
    expect(lastSocket.disconnected).toBe(true);
  });

  describe('coalescing bursts of analytics:updated (Codex finding 2)', () => {
    it('collapses a rapid burst of events into a single refetch', async () => {
      vi.useFakeTimers();
      const { invalidateSpy } = renderWithClient('WATER');

      const socket = latestSocket();
      act(() => socket.trigger('connect'));

      const payload = {
        project: 'WATER' as const,
        eventType: 'PAGE_VIEW',
        pagePath: '/home',
        createdAt: new Date().toISOString(),
      };

      act(() => socket.trigger('analytics:updated', payload));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      act(() => socket.trigger('analytics:updated', payload));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      act(() => socket.trigger('analytics:updated', payload));

      // Still within the coalescing window — no refetch yet.
      expect(invalidateSpy).not.toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });

      expect(invalidateSpy).toHaveBeenCalledTimes(1);
    });

    it('still refetches on a maximum interval when events arrive continuously, faster than the debounce window (Codex review finding)', async () => {
      vi.useFakeTimers();
      const { invalidateSpy } = renderWithClient('WATER');

      const socket = latestSocket();
      act(() => socket.trigger('connect'));

      const payload = {
        project: 'WATER' as const,
        eventType: 'PAGE_VIEW',
        pagePath: '/home',
        createdAt: new Date().toISOString(),
      };

      // Fire an event every 1s — well under the 2.5s debounce window — for
      // 12s straight, so the debounce timer alone would never fire.
      for (let elapsed = 0; elapsed < 12000; elapsed += 1000) {
        act(() => socket.trigger('analytics:updated', payload));

        await act(async () => {
          await vi.advanceTimersByTimeAsync(1000);
        });
      }

      // Despite the continuous stream never going quiet, the max-wait cap
      // must still have forced at least one refetch by now.
      expect(invalidateSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('rejected subscribe ack (Codex finding 3)', () => {
    it('sets status to disconnected instead of staying stuck on "Connecting…"', async () => {
      const { result } = renderWithClient('WATER');

      const socket = latestSocket();
      socket.subscribeAck = { ok: false, error: 'Unauthorized' };
      act(() => socket.trigger('connect'));

      await waitFor(() => expect(result.current.status).toBe('disconnected'));
    });
  });

  describe('token expiry during reconnect (Codex finding 1)', () => {
    it('refreshes the token and manually reconnects after an "io server disconnect"', async () => {
      refreshAccessTokenMock.mockResolvedValue('refreshed');

      const { result } = renderWithClient('WATER');

      const socket = latestSocket();
      act(() => socket.trigger('connect'));
      await waitFor(() => expect(result.current.status).toBe('connected'));

      act(() => socket.trigger('disconnect', 'io server disconnect'));

      await waitFor(() => expect(result.current.status).toBe('disconnected'));
      await waitFor(() => expect(refreshAccessTokenMock).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(socket.connectCallCount).toBe(1));

      // Simulate the manual reconnect succeeding and re-subscribing.
      act(() => socket.trigger('connect'));
      await waitFor(() => expect(result.current.status).toBe('connected'));
    });

    it('gives up and stays Offline without retrying when the refresh itself fails (real session expiry)', async () => {
      refreshAccessTokenMock.mockResolvedValue('failed');

      const { result } = renderWithClient('WATER');

      const socket = latestSocket();
      act(() => socket.trigger('connect'));
      await waitFor(() => expect(result.current.status).toBe('connected'));

      act(() => socket.trigger('disconnect', 'io server disconnect'));

      await waitFor(() => expect(refreshAccessTokenMock).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(result.current.status).toBe('disconnected'));
      // The reconnection loop is explicitly stopped, not left to retry with
      // a token we already know is dead.
      await waitFor(() => expect(socket.disconnectCallCount).toBeGreaterThanOrEqual(1));
      expect(socket.connectCallCount).toBe(0);
    });

    it('does not attempt a token refresh for an ordinary network disconnect', async () => {
      refreshAccessTokenMock.mockResolvedValue('refreshed');

      const { result } = renderWithClient('WATER');

      const socket = latestSocket();
      act(() => socket.trigger('connect'));
      await waitFor(() => expect(result.current.status).toBe('connected'));

      act(() => socket.trigger('disconnect', 'transport close'));

      await waitFor(() => expect(result.current.status).toBe('disconnected'));
      expect(refreshAccessTokenMock).not.toHaveBeenCalled();
    });
  });
});
