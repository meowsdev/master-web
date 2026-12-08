import { create } from 'zustand';

export type EarningsPanelTab = 'EARNINGS' | 'LEVEL';

/*
 * The provider's "আয় ও লেভেল" panel (owner, 2026-12-09): opened from its rail icon, and from Pay Now in the profile
 * header (and the due reminder), which brings it up on "আয়", where the due is paid and money is withdrawn.
 */
interface EarningsPanelState {
  isOpen: boolean;
  tab: EarningsPanelTab;
  open: (tab?: EarningsPanelTab) => void;
  setTab: (tab: EarningsPanelTab) => void;
  close: () => void;
}

export const useEarningsPanelStore = create<EarningsPanelState>((set) => ({
  isOpen: false,
  tab: 'EARNINGS',
  open: (tab = 'EARNINGS') => set({ isOpen: true, tab }),
  setTab: (tab) => set({ tab }),
  close: () => set({ isOpen: false }),
}));
