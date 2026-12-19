'use client';

import { useEffect } from 'react';
import { enablePushNotifications } from '@/lib/push-notifications';

/**
 * Keeps this browser registered for notifications that arrive with the site closed.
 *
 * The permission question itself is asked by `useChatNotifications`, on the person's first click (browsers
 * refuse to ask without one). This only watches for the answer: the moment notifications are allowed — now, or
 * on a visit months ago — the browser's push address is saved on the server. Calling it again costs nothing.
 */
export function usePushNotifications(userId?: string | null) {
  useEffect(() => {
    if (!userId) return;
    let stopped = false;
    const register = () => {
      if (!stopped) void enablePushNotifications();
    };
    register(); // Allowed on an earlier visit: nothing more is needed from the person.
    // Allowed just now: the answer to the question lands a moment after a click, so look again after clicks.
    window.addEventListener('pointerdown', register);
    return () => {
      stopped = true;
      window.removeEventListener('pointerdown', register);
    };
  }, [userId]);
}
