import { create } from 'zustand';

interface OrderConfirmFlowState {
  /** The order whose notice is open, null when none is. */
  orderId: string | null;
  /** The order was just confirmed: the notice opens. */
  start: (orderId: string) => void;
  close: () => void;
}

/**
 * The notice a client reads right after confirming an order (owner, 2026-12-17). The order is already placed and
 * saved before this opens; agreeing or leaving changes nothing about it. Holds the order's id only, no data.
 * Paying is not asked for here: that is asked once a visit while the order runs (OrderAdvanceReminder).
 */
export const useOrderConfirmFlowStore = create<OrderConfirmFlowState>((set) => ({
  orderId: null,
  start: (orderId) => set({ orderId }),
  close: () => set({ orderId: null }),
}));
