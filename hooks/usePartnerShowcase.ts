'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/lib/api-error';
import { translate } from '@/lib/i18n';
import type { PartnerShowcase } from '@/services/partner-page.service';
import { PARTNER_SHOWCASE_QUERY_KEY, partnerShowcaseService } from '@/services/partner-showcase.service';

/** What this partner has written on their own public page, for the editor to open. */
export function usePartnerShowcase(enabled = true) {
  return useQuery({
    queryKey: PARTNER_SHOWCASE_QUERY_KEY,
    queryFn: partnerShowcaseService.get,
    enabled,
  });
}

/**
 * Save it. The answer is the **cleaned** showcase, so the editor is put back to exactly what the page will
 * show -- a link that was refused disappears in front of the partner instead of looking saved.
 */
export function useSavePartnerShowcase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (showcase: PartnerShowcase) => partnerShowcaseService.save(showcase),
    onSuccess: (saved) => {
      queryClient.setQueryData(PARTNER_SHOWCASE_QUERY_KEY, saved);
      toast.success(translate('Your page is saved'));
    },
    onError: (error: unknown) => {
      toast.error(apiErrorMessage(error, translate('Could not save your page')));
    },
  });
}
