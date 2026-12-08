import { create } from 'zustand';
import type { SitePageKey } from '@/services/site-pages.service';

/** A page Company Info can open: a Settings information page, or the provider terms. */
export type CompanyPageKey = SitePageKey | 'PROVIDER_TERMS';

/*
 * Which information page is open in the middle (chat) area (owner, 2026-12-08): a tab in the Support drawer's Company
 * Info opens Terms, Privacy Policy... there, in place of the chat, until it is closed or another chat / tab is chosen.
 */
interface InfoPageState {
  openKey: CompanyPageKey | null;
  open: (key: CompanyPageKey) => void;
  close: () => void;
}

export const useInfoPageStore = create<InfoPageState>((set) => ({
  openKey: null,
  open: (key) => set({ openKey: key }),
  close: () => set({ openKey: null }),
}));
