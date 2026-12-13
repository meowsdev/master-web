import { create } from 'zustand';

/**
 * Which list the staff "All orders" sidebar shows: a counselor's own orders, every order, or the requests waiting for
 * an admin (Work Complete, Hold, Cancel, costs; owner, 2026-12-07: moved here from the rail's "Approvals" icon).
 * null = the default (own orders for a counselor, every order otherwise). A store, so a new-request popup can open it.
 */
export type StaffOrdersView = 'MINE' | 'ALL' | 'REQUESTS';

interface StaffOrdersViewState {
  view: StaffOrdersView | null;
  setView: (view: StaffOrdersView) => void;
}

export const useStaffOrdersViewStore = create<StaffOrdersViewState>((set) => ({
  view: null,
  setView: (view) => set({ view }),
}));
