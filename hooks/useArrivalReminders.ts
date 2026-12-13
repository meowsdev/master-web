'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderCountdown } from '@/lib/order-countdown';
import { formatDhakaTime, formatDuration } from '@/lib/duration';
import { Order } from '@/types/order.types';

interface ArrivalRemindersProps {
  /** A partner or specialist is signed in. */
  isEnabled: boolean;
  userId?: string | null;
  /** The app's sound (it already respects the Sound Notifications setting). */
  playSound: (type: 'offer') => void;
}

const CHECK_EVERY_MS = 30_000;
const storageKey = (userId: string) => `arrival-reminded:${userId}`;

/** Orders already reminded about (this device), so a reload does not remind again. */
function readReminded(userId: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(storageKey(userId)) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

function saveReminded(userId: string, keys: Set<string>) {
  try {
    // Only the latest ones matter.
    localStorage.setItem(storageKey(userId), JSON.stringify([...keys].slice(-100)));
  } catch {
    // Private mode or full storage: at worst the reminder shows again.
  }
}

/**
<<<<<<< Updated upstream
 * "আর ২ ঘণ্টা বাকি": within the last 2 hours before a taken order's slot starts, the partner or specialist gets a
=======
 * "2 hours left": within the last 2 hours before a taken order's slot starts, the partner or specialist gets a
>>>>>>> Stashed changes
 * toast and the sound, once per order and slot (a slot moved by an admin reminds again). Read from the order list
 * the app already keeps (`partner-assigned-orders`, shared by both roles), checked every 30 seconds while the app is
 * open. There is no SMS or phone push yet, so a closed app is not reminded.
 */
export function useArrivalReminders({ isEnabled, userId, playSound }: ArrivalRemindersProps) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isEnabled || !userId || typeof window === 'undefined') return;

    const check = () => {
      const orders = queryClient.getQueryData<Order[]>(['partner-assigned-orders', userId]) ?? [];
      const reminded = readReminded(userId);
      let changed = false;
      for (const order of orders) {
        const countdown = orderCountdown(order, Date.now());
        if (!countdown || countdown.kind !== 'TO_SLOT' || !countdown.isSoon || !order.timing) continue;
        const key = `${order.id}@${order.timing.slotStart}`;
        if (reminded.has(key)) continue;
        reminded.add(key);
        changed = true;
        playSound('offer');
        const service = order.service?.name ?? 'Order';
        toast.warning(
          `⏰ ${formatDuration(Math.ceil(countdown.ms / 60_000))} left before you must leave for the job:${service}${order.referenceCode ? ` (#${order.referenceCode})` : ''}, ${formatDhakaTime(order.timing.slotStart)}`,
          { duration: 20_000 },
        );
      }
      if (changed) saveReminded(userId, reminded);
    };

    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    // The list may arrive after the first check.
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.query.queryKey[0] === 'partner-assigned-orders' && event.query.queryKey[1] === userId && event.action.type === 'success') check();
    });
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [isEnabled, userId, queryClient, playSound]);
}
