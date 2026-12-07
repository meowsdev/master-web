import { useEffect } from 'react';
import { create } from 'zustand';

interface OrderListChipRequestState {
  /** The chip the next order list on screen should switch to; null once a list has taken it. */
  chip: string | null;
  request: (chip: string) => void;
  take: () => string | null;
}

/**
 * Asks the role's order list (customer, provider, technician) to switch to a chip, e.g. "Active" when Support's call
 * question sends the member to their running orders. The request is taken once, so a later visit starts as usual.
 */
export const useOrderListChipRequest = create<OrderListChipRequestState>((set, get) => ({
  chip: null,
  request: (chip) => set({ chip }),
  take: () => {
    const { chip } = get();
    if (chip) set({ chip: null });
    return chip;
  },
}));

/** Used by an order list: applies a requested chip when it is made, or when the list opens with one waiting. */
export function useRequestedOrderChip(setChip: (chip: string) => void) {
  const pending = useOrderListChipRequest((state) => state.chip);
  useEffect(() => {
    if (!pending) return;
    const chip = useOrderListChipRequest.getState().take();
    if (chip) setChip(chip);
  }, [pending, setChip]);
}
