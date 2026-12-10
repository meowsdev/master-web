import { create } from 'zustand';

/*
 * Is the home canvas open in the middle area (owner, 2026-12-10)? The logo (the rail's icon in every role, and the
 * logged-out header's full logo) goes home, and home is the welcome landing a visitor sees: the banner slider and the
 * company's pages. It stays until another chat, order or tab is chosen. Guests see that landing anyway when nothing
 * is open; this is what brings it to a signed-in person.
 */
interface HomeViewState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useHomeViewStore = create<HomeViewState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
