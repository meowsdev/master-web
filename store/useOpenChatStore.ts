import { create } from 'zustand';

interface OpenChatState {
  /** The order whose chat is on screen right now (any role), or null. */
  orderId: string | null;
  setOrderId: (orderId: string | null) => void;
  /** The support thread on screen right now (member: their own; staff: the member they opened), or null. */
  supportThreadId: string | null;
  setSupportThreadId: (threadId: string | null) => void;
}

/** Which chat is open, so a new message there is marked read instead of ringing an alert. */
export const useOpenChatStore = create<OpenChatState>((set) => ({
  orderId: null,
  setOrderId: (orderId) => set({ orderId }),
  supportThreadId: null,
  setSupportThreadId: (supportThreadId) => set({ supportThreadId }),
}));
