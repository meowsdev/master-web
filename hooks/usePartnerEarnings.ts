'use client';

import { useQuery } from '@tanstack/react-query';
import { partnerWalletService } from '@/services/partner-wallet.service';

/* The partner's own earnings and level. Keys carry the user id, so a signed-out partner's numbers never reach the next one. */
export function usePartnerEarnings(userId: string, enabled: boolean) {
  return useQuery({ queryKey: ['partner-earnings', userId], queryFn: partnerWalletService.getEarnings, enabled, refetchInterval: 60000 });
}

export function usePartnerLevel(userId: string, enabled: boolean) {
  return useQuery({ queryKey: ['partner-level', userId], queryFn: partnerWalletService.getLevel, enabled, refetchInterval: 60000 });
}
