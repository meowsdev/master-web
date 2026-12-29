'use client';

import { useQuery } from '@tanstack/react-query';
import { partnerKycService } from '@/services/partner-kyc.service';
import { ServiceKind } from '@/types/catalog.types';

/*
 * The kind of the signed-in account's own partner side: Home & Field or Digital (docs/digital-service.md).
 *
 * It decides what the profile screens show: a digital partner works online and takes orders from anywhere, so
 * they are never asked where they travel (owner, 2026-12-29). Several screens need the same answer, so they share
 * one query key -- the one the verification form already fills -- and one request.
 *
 * `undefined` while it is loading, and for a partner from before the two kinds: the screens then behave as they
 * always did (Home & Field).
 */
export function useMyPartnerKind(userId: string, enabled = true): ServiceKind | undefined {
  const { data } = useQuery({
    queryKey: ['partner-kyc', userId],
    queryFn: () => partnerKycService.getMine().catch(() => null),
    staleTime: 60_000,
    enabled,
  });
  return data?.kind;
}
