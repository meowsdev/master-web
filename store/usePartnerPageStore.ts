import { create } from 'zustand';

/**
 * Whose page the middle of the app is showing (owner, 2027-01-01).
 *
 * Tapping a partner -- in the services list's Partners side, or in the Inbox -- opens their page, never a
 * chat: a client reads who somebody is before handing them work, and the page is where an order with their
 * name on it starts. It holds the account id only; the page itself is fetched where it is drawn
 * (`hooks/usePartners.ts`).
 */
interface PartnerPageState {
  userId: string | null;
  open: (userId: string) => void;
  close: () => void;
}

export const usePartnerPageStore = create<PartnerPageState>((set) => ({
  userId: null,
  open: (userId) => set({ userId }),
  close: () => set({ userId: null }),
}));
