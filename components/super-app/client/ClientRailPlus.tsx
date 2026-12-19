'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { useClientDue } from '@/hooks/useClientDue';
import { useT } from '@/lib/i18n';

/*
 * The client's + on the rail, right above the profile picture (owner, 2026-12-10), exactly like the partner's
 * (PartnerRailPlus). It shows only while something is due: Pay Now then takes the header's spot, so starting a new
 * order moves here. With nothing due the + is back in the header (ClientProfileHeader) and this one hides, so
 * there is always exactly one.
 */
export function ClientRailPlus({ userId, onStartNewOrder }: { userId: string; onStartNewOrder: () => void }) {
  const t = useT();
  const { dueAmount, isLoaded } = useClientDue(userId);
  if (!isLoaded || dueAmount <= 0) return null;
  return (
    <button
      type="button"
      onClick={onStartNewOrder}
      title={t('Start a new order')}
      aria-label={t('Start a new order')}
      className="btn-warm flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
    >
      <HugeiconsIcon icon={PlusSignIcon} size={18} strokeWidth={2.5} />
    </button>
  );
}
