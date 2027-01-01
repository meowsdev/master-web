import { create } from 'zustand';
import { CartLine } from '@/types/catalog.types';

const STORAGE_KEY = 'superapp_cart_v1';

/** Carts by main service id: AC Servicing's cart never mixes with Refrigerator Repair's. */
type Carts = Record<string, CartLine[]>;

function load(): Carts {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Carts) : {};
  } catch {
    return {};
  }
}

function save(carts: Carts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(carts));
  } catch {
    // Private window or full storage: the cart still works for this visit.
  }
}

interface CartState {
  carts: Carts;
  /**
   * The partner this service's cart is being filled for, when the client came from that partner's page
   * (owner, 2027-01-01). Not stored in the browser: it belongs to the visit, and a cart reopened days later
   * should not quietly still be addressed to somebody.
   */
  cartPartners: Record<string, string>;
  /**
   * Adds an option, or raises its quantity if it is already in the cart. `partnerUserId` is the partner whose
   * page it was added from; adding from somebody else's page -- or from the catalog, which names nobody --
   * **starts that service's cart again**, because one order goes to one partner.
   */
  add: (mainServiceId: string, line: CartLine, partnerUserId?: string) => void;
  setQuantity: (mainServiceId: string, variantId: string, quantity: number) => void;
  remove: (mainServiceId: string, variantId: string) => void;
  clear: (mainServiceId: string) => void;
}

/**
 * The client's carts, kept in this browser so a guest can fill one and log in to order it. Prices here are only
 * what the card showed; the backend prices the order itself.
 */
export const useCartStore = create<CartState>((set, get) => {
  const update = (next: Carts) => {
    save(next);
    set({ carts: next });
  };
  return {
    carts: load(),
    cartPartners: {},
    add: (mainServiceId, line, partnerUserId) => {
      const heldFor = get().cartPartners[mainServiceId];
      if ((partnerUserId ?? '') !== (heldFor ?? '')) {
        const partners = { ...get().cartPartners };
        if (partnerUserId) partners[mainServiceId] = partnerUserId;
        else delete partners[mainServiceId];
        set({ cartPartners: partners });
        update({ ...get().carts, [mainServiceId]: [line] });
        return;
      }
      const current = get().carts[mainServiceId] ?? [];
      const existing = current.find((item) => item.variantId === line.variantId);
      const lines = existing
        ? current.map((item) => (item.variantId === line.variantId ? { ...item, quantity: item.quantity + line.quantity } : item))
        : [...current, line];
      update({ ...get().carts, [mainServiceId]: lines });
    },
    setQuantity: (mainServiceId, variantId, quantity) => {
      const lines = (get().carts[mainServiceId] ?? []).map((item) => (item.variantId === variantId ? { ...item, quantity: Math.max(1, quantity) } : item));
      update({ ...get().carts, [mainServiceId]: lines });
    },
    remove: (mainServiceId, variantId) => {
      const lines = (get().carts[mainServiceId] ?? []).filter((item) => item.variantId !== variantId);
      update({ ...get().carts, [mainServiceId]: lines });
    },
    clear: (mainServiceId) => {
      const next = { ...get().carts };
      delete next[mainServiceId];
      const partners = { ...get().cartPartners };
      delete partners[mainServiceId];
      set({ cartPartners: partners });
      update(next);
    },
  };
});

/** A line's amount as the card showed it: fixed-price options always count once. */
export const cartLineAmount = (line: CartLine) => line.unitPrice * (line.priceUnit === 'FIXED' ? 1 : line.quantity);
