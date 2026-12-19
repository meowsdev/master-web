'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { translate } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { supportChatService } from '@/services/support-chat.service';
import { SupportHandler, SupportLock } from '@/types/support-chat.types';

/** While typing, the handler's "still here" goes to the server at most this often (the lock lapses after 5 minutes). */
const TOUCH_EVERY_MS = 60_000;
/** How often a waiting viewer checks whether the lock has lapsed. */
const CHECK_EVERY_MS = 20_000;

/**
 * Staff, one support thread (owner, 2026-12-07): opening it makes it theirs; other staff see who handles it and may
 * only read. Typing and sending keep it theirs; leaving frees it at once, otherwise it lapses 5 minutes after their
 * last action. Admin and manager may take it over. The server checks the same rules on every message.
 * `null` until known: the message box waits (never lets two people write by accident).
 */
export function useSupportLock(userId: string, threadId: string | null, enabled: boolean) {
  const queryClient = useQueryClient();
  // Kept with its thread, so another thread starts unknown (null) without a reset.
  const [state, setState] = useState<{ threadId: string; lock: SupportLock } | null>(null);
  const lock = state && state.threadId === threadId ? state.lock : null;
  const lastTouch = useRef(0);
  const isMineRef = useRef(false);
  useEffect(() => {
    isMineRef.current = Boolean(lock?.isMine);
  }, [lock?.isMine]);

  const setLock = useCallback(
    (next: SupportLock | ((current: SupportLock | null) => SupportLock)) => {
      if (!threadId) return;
      setState((current) => {
        const before = current && current.threadId === threadId ? current.lock : null;
        return { threadId, lock: typeof next === 'function' ? next(before) : next };
      });
    },
    [threadId],
  );

  const apply = useCallback(
    (next: SupportLock) => {
      setLock(next);
      if (next.isMine) lastTouch.current = Date.now();
    },
    [setLock],
  );

  // Open: take it (or learn who has it). Leave: free it if it is ours.
  useEffect(() => {
    if (!enabled || !threadId) return;
    let isActive = true;
    supportChatService
      .claimLock(threadId)
      .then((next) => isActive && apply(next))
      // Cannot tell: let them write; the server still refuses if someone else has it.
      .catch(() => isActive && setLock({ handler: null, isMine: false }));
    return () => {
      isActive = false;
      if (isMineRef.current) void supportChatService.releaseLock(threadId).catch(() => {});
    };
  }, [enabled, threadId, apply, setLock]);

  // Someone took it, or left it: every staff member's open thread hears at once (socket), and checks now and then.
  useEffect(() => {
    if (!enabled || !threadId) return;
    const onChange = (event: { threadId: string; handler: SupportHandler }) => {
      void queryClient.invalidateQueries({ queryKey: ['support-directory', userId] });
      if (event.threadId !== threadId) return;
      setLock({ handler: event.handler, isMine: event.handler?.id === userId });
    };
    const check = () => void supportChatService.getLock(threadId).then(setLock).catch(() => {});
    const socket = getChatSocket();
    socket?.on('supportThreadLock', onChange);
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      socket?.off('supportThreadLock', onChange);
      clearInterval(timer);
    };
  }, [enabled, threadId, userId, queryClient, setLock]);

  /** Typing: keep it ours (or take it if it became free). Throttled. */
  const touch = useCallback(() => {
    if (!enabled || !threadId || Date.now() - lastTouch.current < TOUCH_EVERY_MS) return;
    lastTouch.current = Date.now();
    void supportChatService.claimLock(threadId).then(apply).catch(() => {});
  }, [enabled, threadId, apply]);

  const takeOver = useCallback(() => {
    if (!threadId) return;
    supportChatService
      .claimLock(threadId, true)
      .then(apply)
      .catch(() => toast.error(translate('It could not be taken, please try again')));
  }, [threadId, apply]);

  /** A message was sent: the server made it ours. */
  const markMine = useCallback(() => {
    lastTouch.current = Date.now();
    setLock((current) => (current?.isMine ? current : { handler: { id: userId, name: null }, isMine: true }));
  }, [userId, setLock]);

  const isLockedByOther = Boolean(enabled && lock && lock.handler && !lock.isMine);
  return { lock, isLockedByOther, isWaiting: enabled && threadId !== null && lock === null, touch, takeOver, markMine };
}
