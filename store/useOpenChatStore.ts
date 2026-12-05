import { create } from 'zustand';

interface OpenChatState {
  /** The order whose chat is on screen right now (any role), or null. */
  orderId: string | null;
  setOrderId: (orderId: string | null) => void;
}

/** Which order chat is open, so a new message there is marked read instead of ringing an alert. */
export const useOpenChatStore = create<OpenChatState>((set) => ({
  orderId: null,
  setOrderId: (orderId) => set({ orderId }),
}));
