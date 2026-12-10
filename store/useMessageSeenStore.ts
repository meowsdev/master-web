import { create } from 'zustand';

/** Which of my messages the "who has seen it" panel is about (the panel reads the chat's read state itself). */
export interface SeenTarget {
  orderId: string;
  messageId: string;
  messageAt: string;
  senderId: string;
  /** Who wrote it, for the panel's title line (the office opens this on anyone's message). */
  senderName?: string | null;
}

interface MessageSeenState {
  target: SeenTarget | null;
  choose: (target: SeenTarget) => void;
  clear: () => void;
}

export const useMessageSeenStore = create<MessageSeenState>((set) => ({
  target: null,
  choose: (target) => set({ target }),
  clear: () => set({ target: null }),
}));
