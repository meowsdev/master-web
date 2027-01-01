import { create } from 'zustand';

/**
 * Right-hand panels of the Services tab: one sub-service's details, the cart checkout, or the Custom request form.
 * They open from inside the chat canvas, far from useSuperAppModals, so their state lives here and that hook joins
 * it to the one-panel-at-a-time rule (AGENTS.md §9). Holds ids only, no data.
 */
export type CatalogPanelKind = 'mainService' | 'subService' | 'checkout' | 'custom';

interface CatalogPanelState {
  kind: CatalogPanelKind | null;
  /** The main service (chat) the panel belongs to. */
  mainServiceId: string | null;
  /** The sub-service shown by the details panel. */
  subServiceId: string | null;
  /**
   * The partner the client picked themselves, when they came from that partner's page (owner, 2027-01-01):
   * the order is theirs from the start and no offer goes out. Only a **custom** request carries one --
   * ordering a package from a profile was taken out (owner, 2027-01-01) -- so it is null everywhere else,
   * which is the catalog's ordinary way round: the client orders, and dispatch finds who does it.
   */
  partnerUserId: string | null;
  /** Overview, FAQ, How to order, Review and Details of a main service: opens with its chat. */
  openMainService: (mainServiceId: string) => void;
  openSubService: (mainServiceId: string, subServiceId: string) => void;
  openCheckout: (mainServiceId: string) => void;
  /** null: opened from a + / Place Order button with no chat open; the client picks the service in the form. */
  openCustom: (mainServiceId: string | null, partnerUserId?: string) => void;
  close: () => void;
}

export const useCatalogPanelStore = create<CatalogPanelState>((set) => ({
  kind: null,
  mainServiceId: null,
  subServiceId: null,
  partnerUserId: null,
  openMainService: (mainServiceId) => set({ kind: 'mainService', mainServiceId, subServiceId: null, partnerUserId: null }),
  openSubService: (mainServiceId, subServiceId) =>
    set({ kind: 'subService', mainServiceId, subServiceId, partnerUserId: null }),
  openCheckout: (mainServiceId) => set({ kind: 'checkout', mainServiceId, subServiceId: null }),
  openCustom: (mainServiceId, partnerUserId) =>
    set({ kind: 'custom', mainServiceId, subServiceId: null, partnerUserId: partnerUserId ?? null }),
  close: () => set({ kind: null, mainServiceId: null, subServiceId: null, partnerUserId: null }),
}));
