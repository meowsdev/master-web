'use client';

import { useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { callEngine } from '@/lib/call/call-engine';
import { CALL_EVENTS, scopeKey } from '@/lib/call/call-types';
import { queryClient } from '@/lib/query-client';
import { chatUnreadKey } from '@/hooks/useChatUnread';
import { supportUnreadKey } from '@/hooks/useSupportChat';
import type { CallScope, CallSummary, CallTarget } from '@/lib/call/call-types';
import { getChatSocket } from '@/lib/socket';
import { useCallStore } from '@/store/useCallStore';

/*
 * The one way a screen uses calls (docs/calls.md):
 *
 *   const { startCall } = useCall();
 *   <OrderChatComposer onCall={() => startCall({ scope: 'ORDER', scopeId: order.id })} ... />
 *   <OrderChatComposer onCall={() => startCall({ scope: 'SUPPORT', scopeId: threadId })} ... />
 *   <OngoingCallBar scope="ORDER" scopeId={order.id} />   // "Ongoing call · Join" for whoever is not in it
 *
 * Ringing, answering, the call card and hanging up are handled once for the whole app (useCallSignals +
 * CallScreen in app/page.tsx). Errors (no microphone permission, chat closed, someone else took the call) show as a
 * toast; startCall / joinCall also resolve to false then.
 */
export function useCall() {
  const status = useCallStore((state) => state.status);
  const call = useCallStore((state) => state.call);

  const startCall = useCallback(async (target: CallTarget) => {
    try {
      await callEngine.start(target);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The call could not be made');
      return false;
    }
  }, []);

  const joinCall = useCallback(async (summary: Pick<CallSummary, 'id' | 'kind'>) => {
    try {
      await callEngine.join(summary);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'You could not join the call');
      return false;
    }
  }, []);

  return {
    /** Call from a place (order chat → group, support thread → 1-to-1). Joins the call if one already runs there. */
    startCall,
    /** Answer a ringing call / join a running group call (also one missed earlier). */
    joinCall,
    declineCall: useCallback((callId: string) => callEngine.decline(callId), []),
    hangUp: useCallback(() => callEngine.hangUp(), []),
    toggleMute: useCallback(() => callEngine.toggleMute(), []),
    toggleCamera: useCallback(() => callEngine.toggleCamera(), []),
    /** true while this tab is in (or calling out on, or reconnecting to) a call. */
    isInCall: status !== 'idle' && status !== 'ended',
    call,
    status,
  };
}

/**
 * The GROUP call running in one place right now (null: none), kept live by the socket (`call:scope-update`).
 * Asks the server once on mount and again after every reconnect. A place where calls are not allowed (a closed
 * order) simply has none.
 */
export function useScopeCall(scope: CallScope, scopeId: string | null | undefined) {
  const key = scopeId ? scopeKey(scope, scopeId) : null;
  const call = useCallStore((state) => (key ? state.scopeCalls[key] ?? null : null));

  useEffect(() => {
    if (!scopeId) return;
    const socket = getChatSocket();
    if (!socket) return;
    const refresh = () => void callEngine.activeIn({ scope, scopeId }).catch(() => undefined);
    if (socket.connected) refresh();
    socket.on('connect', refresh);
    return () => {
      socket.off('connect', refresh);
    };
  }, [scope, scopeId]);

  return call;
}

/** Mount once for the logged-in user (app/page.tsx): listens for incoming calls and call events on the socket. */
export function useCallSignals(userId: string | null | undefined) {
  useEffect(() => {
    if (!userId) return;
    const socket = getChatSocket();
    if (!socket) return;
    const unbind = callEngine.bind(socket);
    // A call ended and its history line is in the chat now: that chat (and its lists and counts) refresh.
    const handleLogged = ({ scope, scopeId }: { scope: string; scopeId: string }) => {
      if (scope === 'ORDER') void queryClient.invalidateQueries({ queryKey: ['order-chat-messages', userId, scopeId] });
      if (scope === 'SUPPORT') {
        void queryClient.invalidateQueries({ queryKey: ['support-messages', userId, scopeId] });
        void queryClient.invalidateQueries({ queryKey: ['support-mine', userId] });
        void queryClient.invalidateQueries({ queryKey: ['support-directory', userId] });
        void queryClient.invalidateQueries({ queryKey: supportUnreadKey(userId) });
      }
      void queryClient.invalidateQueries({ queryKey: chatUnreadKey(userId) });
    };
    socket.on(CALL_EVENTS.logged, handleLogged);
    // The order calls running now, for the "Call in progress" badge on the order cards; again after every reconnect
    // (calls may have started or ended while the socket was away). Staff see every order's call without ringing.
    const loadOrderCalls = () => void callEngine.activeList('ORDER').catch(() => undefined);
    if (socket.connected) loadOrderCalls();
    socket.on('connect', loadOrderCalls);
    return () => {
      socket.off('connect', loadOrderCalls);
      socket.off(CALL_EVENTS.logged, handleLogged);
      unbind();
      // Logged out or switched user: leave any call of the previous session.
      callEngine.hangUp();
      useCallStore.setState({ incoming: [], scopeCalls: {} });
    };
  }, [userId]);
}
