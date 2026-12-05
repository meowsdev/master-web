import { create } from 'zustand';

interface OrderActivityState {
  /** Order id → when something happened in it here and now (a message sent or received), before the list refetches. */
  bumps: Record<string, string>;
  bump: (orderId: string, at?: string) => void;
}

/*
 * Moves an order to the top of every order list the moment a message is sent or arrives, like WhatsApp. The lists
 * also get the backend's `lastActivityAt` on their next refetch (every few seconds), which covers everything else.
 */
export const useOrderActivityStore = create<OrderActivityState>((set) => ({
  bumps: {},
  bump: (orderId, at = new Date().toISOString()) =>
    set((state) => (state.bumps[orderId] && state.bumps[orderId] >= at ? state : { bumps: { ...state.bumps, [orderId]: at } })),
}));
