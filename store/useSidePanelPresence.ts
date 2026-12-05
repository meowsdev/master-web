import { useEffect } from 'react';
import { create } from 'zustand';

interface SidePanelPresenceState {
  /** How many right-hand panels are on screen now (normally 0 or 1). */
  openCount: number;
  add: () => void;
  remove: () => void;
}

/**
 * Whether any right-hand panel is open, whoever opened it (a modal flag, the order panel store, or a component's own
 * state). The middle canvas reads it to make room beside the panel instead of hiding under it.
 */
export const useSidePanelPresence = create<SidePanelPresenceState>((set) => ({
  openCount: 0,
  add: () => set((state) => ({ openCount: state.openCount + 1 })),
  remove: () => set((state) => ({ openCount: Math.max(0, state.openCount - 1) })),
}));

/** Counts this panel as open while it is mounted. */
export function useRegisterSidePanel() {
  useEffect(() => {
    useSidePanelPresence.getState().add();
    return () => useSidePanelPresence.getState().remove();
  }, []);
}
