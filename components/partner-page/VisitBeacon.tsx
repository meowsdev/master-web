'use client';

import { useEffect } from 'react';
import { API_BASE_URL } from '@/lib/api-config';

/** Below this, somebody glanced at the page and left; above it, they read it. */
const READ_AFTER_MS = 15_000;

/**
 * Says, once, that this visit lasted long enough to be a read (owner, 2026-12-31: "কতজন দেখল, কতজন চলে গেল").
 *
 * `sendBeacon` and not `fetch`, because it has to survive the tab being closed -- which is exactly the moment
 * it fires. With no visit to report (a preview fetcher, a prefetch, a count that failed) it does nothing.
 */
export function VisitBeacon({ visitId }: { visitId: string | null }) {
  useEffect(() => {
    if (!visitId) return;
    const timer = setTimeout(() => {
      navigator.sendBeacon?.(`${API_BASE_URL}/partner-page/visits/${visitId}/viewed`);
    }, READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [visitId]);

  return null;
}
