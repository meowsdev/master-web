import { create } from 'zustand';

interface OrderConfirmFlowState {
  /** The order whose notice is open, null when none is. */
  orderId: string | null;
  /**
   * True while the "would you like to pay now?" reminder is on screen. The Order details panel waits for it, just
   * as it waits for the notice (owner, 2026-12-18): otherwise the details panel opens on top of the reminder, the
   * "only one panel at a time" rule closes the reminder, and the client never gets to read it.
   */
  isAdvanceReminderOpen: boolean;
  /** The order was just confirmed: the notice opens. */
  start: (orderId: string) => void;
  close: () => void;
  setAdvanceReminderOpen: (isOpen: boolean) => void;
}

/**
 * The notice a client reads right after confirming an order (owner, 2026-12-17). The order is already placed and
 * saved before this opens; agreeing or leaving changes nothing about it. Holds the order's id only, no data.
 * Paying is not asked for here: that is asked once a visit while the order runs (OrderAdvanceReminder).
 */
export const useOrderConfirmFlowStore = create<OrderConfirmFlowState>((set) => ({
  orderId: null,
  isAdvanceReminderOpen: false,
  start: (orderId) => set({ orderId }),
  close: () => set({ orderId: null }),
  setAdvanceReminderOpen: (isOpen) => set({ isAdvanceReminderOpen: isOpen }),
}));
