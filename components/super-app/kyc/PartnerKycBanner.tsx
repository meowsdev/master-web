'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { partnerKycService } from '@/services/partner-kyc.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { myKycQueryKey } from './kyc-draft';
import { useT } from '@/lib/i18n';

const autoOpenedKey = (userId: string) => `kyc-auto-opened:${userId}`;

/** Opens the verification panel. */
export const openPartnerKyc = () => useOrderPanelStore.getState().open(null, 'partnerKyc');

/*
 * Top of the partner's list until they are verified: where their verification stands and a button to it.
 * Not sent yet or rejected: the panel also opens by itself once per browser session after login (closing it
 * is allowed; this banner stays as the reminder).
 */
export function PartnerKycBanner({ userId }: { userId: string }) {
  const t = useT();
  const { data } = useQuery({ queryKey: myKycQueryKey(userId), queryFn: partnerKycService.getMine, staleTime: 30_000 });
  const needsAction = Boolean(data && (!data.kyc || data.kyc.status === 'REJECTED'));

  useEffect(() => {
    if (!needsAction) return;
    try {
      if (sessionStorage.getItem(autoOpenedKey(userId))) return;
      sessionStorage.setItem(autoOpenedKey(userId), '1');
    } catch {
      // No session storage (private mode): opening once per page load is fine too.
    }
    // Never over a panel the partner already opened.
    if (!useOrderPanelStore.getState().kind) openPartnerKyc();
  }, [needsAction, userId]);

  if (!data || data.kyc?.status === 'APPROVED') return null;

  const isWaiting = data.kyc?.status === 'PENDING';

  return (
    <div className="mt-[8px] flex justify-center rounded-[12px] p-[12px]">
      <button type="button" onClick={openPartnerKyc} className="h-[32px] cursor-pointer rounded-[8px] bg-primary px-[12px] text-[13px] font-semibold text-white hover:bg-primary/90">
        {isWaiting ? t('See what you submitted') : t('Verify now')}
      </button>
    </div>
  );
}
