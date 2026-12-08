'use client';

import { useProviderWallet } from '@/hooks/useProviderWallet';
import { newOrderMenu } from '@/lib/new-order-menu';
import { PlusMenuButton } from '../PlusMenuButton';

/*
 * The provider's + on the rail, right above the profile picture (owner, 2026-12-09). It shows only while a due is open:
 * Pay Now then takes the header's spot, so New order / Quotation moves here. With nothing due the + is back in the
 * header (ProviderProfileHeader) and this one hides, so there is always exactly one.
 */
export function ProviderRailPlus({ userId }: { userId: string }) {
  const { dueAmount, isLoaded } = useProviderWallet(userId);
  if (!isLoaded || dueAmount <= 0) return null;
  return <PlusMenuButton items={newOrderMenu('providerOrder', true)} label="New order or quotation" opens="right" tone="warm" size="rail" />;
}
