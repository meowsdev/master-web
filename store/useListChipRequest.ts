import { useEffect } from 'react';
import { create } from 'zustand';

/** Which list a waiting request is for, so one list never takes another's chip. */
export type ChipListScope = 'ORDERS' | 'MEMBERS';

interface ListChipRequestState {
  /** The chip the next list of that scope should switch to; null once a list has taken it. */
  pending: { scope: ChipListScope; chip: string } | null;
  request: (scope: ChipListScope, chip: string) => void;
  take: (scope: ChipListScope) => string | null;
}

/**
 * Asks a list on screen to switch to one of its chips: an order list (client, partner, specialist), e.g. "Active"
 * when Support's call question sends the member to their running orders, or staff's member list, e.g. "Verification
 * request" when the bell's KYC line is tapped. The request is taken once, so a later visit starts as usual.
 */
export const useListChipRequest = create<ListChipRequestState>((set, get) => ({
  pending: null,
  request: (scope, chip) => set({ pending: { scope, chip } }),
  take: (scope) => {
    const { pending } = get();
    if (!pending || pending.scope !== scope) return null;
    set({ pending: null });
    return pending.chip;
  },
}));

/** Used by a list: applies a requested chip when it is made, or when the list opens with one waiting. */
export function useRequestedListChip(scope: ChipListScope, setChip: (chip: string) => void) {
  const pending = useListChipRequest((state) => state.pending);
  useEffect(() => {
    if (pending?.scope !== scope) return;
    const chip = useListChipRequest.getState().take(scope);
    if (chip) setChip(chip);
  }, [pending, scope, setChip]);
}
