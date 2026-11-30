import { create } from 'zustand';
import { useAuthStore } from '@/store/useAuthStore';

/** The backend's `code` when no provider covers the order's area: the request was kept, the order was not made. */
export const AREA_NOT_COVERED = 'AREA_NOT_COVERED';

export const isAreaNotCovered = (error: unknown) =>
  (error as { response?: { data?: { code?: string } } })?.response?.data?.code === AREA_NOT_COVERED;

/** Whether the "your area is not covered yet" notice is open, and who it is for (the customer, or staff booking). */
export const useAreaNotCoveredStore = create<{ audience: 'customer' | 'staff' | null; show: (audience: 'customer' | 'staff') => void; hide: () => void }>((set) => ({
  audience: null,
  show: (audience) => set({ audience }),
  hide: () => set({ audience: null }),
}));

/**
 * Opens the notice when the order failed because the area is not covered. True when it did. A customer is told we
 * will let them know; staff or a provider booking for a customer are told it went to the Unserved list.
 */
export function showAreaNotCovered(error: unknown) {
  if (!isAreaNotCovered(error)) return false;
  const { activeRole, user } = useAuthStore.getState();
  const role = activeRole ?? user?.role ?? 'CUSTOMER';
  useAreaNotCoveredStore.getState().show(role === 'CUSTOMER' ? 'customer' : 'staff');
  return true;
}
