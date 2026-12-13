import { create } from 'zustand';
import { OrderStatus } from '@/types/order.types';

/** The status box option the right-hand form (StatusChangePanel) is for. */
export interface ChosenStatusChange {
  change: { status: OrderStatus } | { onHold: boolean };
  /** "Active → Cancel", shown as the form's heading. */
  label: string;
  /** What this change cannot undo, shown before confirming. */
  warning?: string;
  /** A partner's / specialist's hold or cancel, or the client's cancel: it goes to staff as a request. */
  needsApproval: boolean;
  /**
   * The client asking to cancel their own order (owner, 2026-12-10): they are asked only why. What was paid and
   * what the parts cost is for the worker and the staff who approve, so the form leaves those questions out.
   */
  isClientRequest?: boolean;
}

interface StatusChangeState {
  chosen: ChosenStatusChange | null;
  choose: (chosen: ChosenStatusChange) => void;
}

/** Which status change the right-hand form is filling in. The panel itself opens through useOrderPanelStore. */
export const useStatusChangeStore = create<StatusChangeState>((set) => ({
  chosen: null,
  choose: (chosen) => set({ chosen }),
}));
