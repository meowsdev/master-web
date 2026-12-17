import { useEffect, useRef } from 'react';
import { create } from 'zustand';

interface SidePanelPresenceState {
  /** How many right-hand panels are on screen now (normally 0 or 1). */
  openCount: number;
  /**
   * How many of those must be answered before anything else may be done (an unfinished sign-up, a specialist's
   * unfilled profile): they catch the clicks outside them, so a panel that opens by itself holds back.
   */
  blockingCount: number;
  add: (isBlocking?: boolean) => void;
  remove: (isBlocking?: boolean) => void;
}

/**
 * Whether any right-hand panel is open, whoever opened it (a modal flag, the order panel store, or a component's own
 * state). The middle canvas reads it to make room beside the panel instead of hiding under it.
 */
export const useSidePanelPresence = create<SidePanelPresenceState>((set) => ({
  openCount: 0,
  blockingCount: 0,
  add: (isBlocking) =>
    set((state) => ({ openCount: state.openCount + 1, blockingCount: state.blockingCount + (isBlocking ? 1 : 0) })),
  remove: (isBlocking) =>
    set((state) => ({
      openCount: Math.max(0, state.openCount - 1),
      blockingCount: Math.max(0, state.blockingCount - (isBlocking ? 1 : 0)),
    })),
}));

/**
 * Counts this panel as open while it is mounted; isBlocking also counts it as one that must be answered first.
 * Read once, when the panel opens: whether a panel blocks the screen is decided when it is written, never halfway
 * through its life, and this way counting up and counting down always agree.
 */
export function useRegisterSidePanel(isBlocking = false) {
  const isBlockingRef = useRef(isBlocking);
  useEffect(() => {
    const blocks = isBlockingRef.current;
    useSidePanelPresence.getState().add(blocks);
    return () => useSidePanelPresence.getState().remove(blocks);
  }, []);
}
