'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { useCustomerDue } from '@/hooks/useCustomerDue';

/*
 * The customer's + on the rail, right above the profile picture (owner, 2026-12-10), exactly like the provider's
 * (ProviderRailPlus). It shows only while something is due: Pay Now then takes the header's spot, so starting a new
 * order moves here. With nothing due the + is back in the header (CustomerProfileHeader) and this one hides, so
 * there is always exactly one.
 */
export function CustomerRailPlus({ userId, onStartNewOrder }: { userId: string; onStartNewOrder: () => void }) {
  const { dueAmount, isLoaded } = useCustomerDue(userId);
  if (!isLoaded || dueAmount <= 0) return null;
  return (
    <button
      type="button"
      onClick={onStartNewOrder}
      title="Start a new order"
      aria-label="Start a new order"
      className="btn-warm flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
    >
      <HugeiconsIcon icon={PlusSignIcon} size={18} strokeWidth={2.5} />
    </button>
  );
}
