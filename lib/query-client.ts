import { QueryClient } from '@tanstack/react-query';

/**
 * Was this worth asking again?
 *
 * A request that never arrived is worth a second try. An answer the server
 * actually gave — "you may not read this" (403), "no such thing" (404),
 * "your session ran out" (401) — will not change by being asked twice, so a
 * retry is only noise in the log and work for the server (owner's log,
 * 2026-12-31). A 401 is left to the api client, which refreshes the session
 * once and replays the call itself.
 */
function retryUnlessTheServerAnswered(failureCount: number, error: unknown): boolean {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) return false;
  return failureCount < 1;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: retryUnlessTheServerAnswered,
      refetchOnWindowFocus: false,
    },
  },
});
