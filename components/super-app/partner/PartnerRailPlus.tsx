'use client';

import { usePartnerWallet } from '@/hooks/usePartnerWallet';
import { newOrderMenu } from '@/lib/new-order-menu';
import { PlusMenuButton } from '../PlusMenuButton';
import { useT } from '@/lib/i18n';

/*
 * The partner's + on the rail, right above the profile picture (owner, 2026-12-09). It shows only while a due is open:
 * Pay Now then takes the header's spot, so New order / Quotation moves here. With nothing due the + is back in the
 * header (PartnerProfileHeader) and this one hides, so there is always exactly one.
 */
export function PartnerRailPlus({ userId }: { userId: string }) {
  const t = useT();
  const { dueAmount, isLoaded } = usePartnerWallet(userId);
  if (!isLoaded || dueAmount <= 0) return null;
  return <PlusMenuButton items={newOrderMenu('partnerOrder', true)} label={t('New order or quotation')} opens="right" tone="warm" size="rail" />;
}
