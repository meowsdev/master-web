'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { partnerAreasService, PartnerServiceArea } from '@/services/partner-areas.service';

/* Query keys carry the user id (AGENTS.md §7) so one account never reads another's areas. */
export function usePartnerAreas(userId: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['partner-areas', userId],
    queryFn: partnerAreasService.getMyAreas,
    // A digital partner has no work areas, so their form does not ask for them (docs/digital-service.md).
    enabled,
  });
}

/** `quiet`: the caller says it was saved (the verification form's Next saves several things at once). */
export function useSavePartnerAreas(userId: string, { quiet = false }: { quiet?: boolean } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (areas: PartnerServiceArea[]) => partnerAreasService.saveMyAreas(areas),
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
