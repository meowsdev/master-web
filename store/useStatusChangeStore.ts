import { create } from 'zustand';
import { OrderStatus } from '@/types/order.types';

/** The status box option the right-hand form (StatusChangePanel) is for. */
export interface ChosenStatusChange {
  change: { status: OrderStatus } | { onHold: boolean };
  /** "Active → Cancel", shown as the form's heading. */
  label: string;
  /** What this change cannot undo, shown before confirming. */
  warning?: string;
  /** A provider's / technician's hold or cancel: it goes to an admin as a request. */
  needsApproval: boolean;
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
