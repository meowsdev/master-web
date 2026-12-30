'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { partnerAreasService, PartnerServiceArea } from '@/services/partner-areas.service';
import { partnerKycService } from '@/services/partner-kyc.service';

/*
 * `forMember`: this `userId` is somebody else, and the office is reading or saving their areas while filling in
 * their verification form (owner, 2026-12-30). The same picker then serves both, over the office's own routes.
 * Left out — the partner's own screens — nothing changes: it is still the `me` call it always was.
 */
/* Query keys carry the user id (AGENTS.md §7) so one account never reads another's areas. */
export function usePartnerAreas(userId: string, { enabled = true, forMember = false }: { enabled?: boolean; forMember?: boolean } = {}) {
  return useQuery({
    queryKey: ['partner-areas', userId],
    queryFn: () => (forMember ? partnerKycService.memberAreas(userId) : partnerAreasService.getMyAreas()),
    // A digital partner has no work areas, so their form does not ask for them (docs/digital-service.md).
    enabled,
  });
}

/** `quiet`: the caller says it was saved (the verification form's Next saves several things at once). */
export function useSavePartnerAreas(userId: string, { quiet = false, forMember = false }: { quiet?: boolean; forMember?: boolean } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (areas: PartnerServiceArea[]) => (forMember ? partnerKycService.saveMemberAreas(userId, areas) : partnerAreasService.saveMyAreas(areas)),
    onSuccess: (saved) => {
      queryClient.setQueryData(['partner-areas', userId], saved);
      if (!quiet) toast.success(translate('Your areas are saved'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save your areas'));
    },
  });
}
