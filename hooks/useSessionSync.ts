'use client';

import { useEffect } from 'react';
import { subscribeToAuthEvents } from '@/lib/auth-channel';
import { endLocalSession, markSessionRefreshed } from '@/lib/auth-session';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';

/**
 * Keeps this tab consistent with the session:
 *  - logout in any other tab logs this tab out too,
 *  - a refresh in another tab is noted (and legacy tokens re-read),
 *  - on load, a returning user is re-validated; the 401 interceptor silently
 *    refreshes an expired access token before this call is retried.
 */
export function useSessionSync() {
  useEffect(() => {
    const unsubscribe = subscribeToAuthEvents((message) => {
      if (message === 'LOGOUT') {
        endLocalSession({ broadcast: false, redirect: true });
        return;
      }
      markSessionRefreshed();
      // Legacy sessions keep rotated tokens in localStorage.
      void useAuthStore.persist.rehydrate();
    });

    const refreshUser = () => {
      if (!useAuthStore.getState().isAuthenticated) return;
      authService
        .getMe()
        .then((freshUser) => {
          // Keep the active role the user picked; only refresh profile data. When that role is no longer theirs
          // (staff closed their provider side and moved them to the customer side: owner, 2026-12-09), follow the
          // server's role instead, so the app does not stay on a side every request now refuses.
          const { activeRole } = useAuthStore.getState();
          const stillTheirs = !activeRole || activeRole === freshUser.role || (freshUser.availableRoles ?? []).includes(activeRole);
          useAuthStore.setState(stillTheirs ? { user: freshUser } : { user: freshUser, activeRole: freshUser.role });
        })
        .catch(() => {
          // 401 is handled by the interceptor; network errors keep the session.
        });
    };
    refreshUser();
    // Coming back to the tab reads it again, so a change made by staff shows without a reload.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshUser();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
