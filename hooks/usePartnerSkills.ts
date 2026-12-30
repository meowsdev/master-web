'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { partnerKycService } from '@/services/partner-kyc.service';
import { serviceAssigneeService } from '@/services/service-assignee.service';
import { servicesService } from '@/services/services.service';
import { Service } from '@/types/service.types';

/* Query keys carry the user id (AGENTS.md §7), so one account never reads another's skills. */
/*
 * `forMember`: this `userId` is somebody else, and the office is reading or saving their services while filling
 * in their verification form (owner, 2026-12-30). Left out, every existing screen keeps the `me` calls it had.
 */
export function usePartnerSkills(userId: string, { forMember = false }: { forMember?: boolean } = {}) {
  // Its own key: 'super-app-services' holds the chat list's main services, not these sub-services. Sharing it
  // fed main-service ids to the picker, and the backend drops those on save. Always fresh, so a sub-service the
  // admin just added can be ticked.
  const services = useQuery<Service[]>({ queryKey: ['partner-skill-services'], queryFn: () => servicesService.getServices(), staleTime: 0 });
  const mySkills = useQuery({
    queryKey: ['partner-my-skills', userId],
    queryFn: () => (forMember ? partnerKycService.memberSkills(userId) : serviceAssigneeService.getMySkills()),
  });
  return { services: services.data ?? [], mySkills: mySkills.data, isLoading: services.isLoading || mySkills.isLoading };
}

/** `quiet`: the caller says it was saved (the verification form's Next saves several things at once). A service
 *  that could not be saved is still reported, quiet or not. */
export function useSavePartnerSkills(userId: string, { quiet = false, forMember = false }: { quiet?: boolean; forMember?: boolean } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (serviceIds: string[]) => (forMember ? partnerKycService.saveMemberSkills(userId, serviceIds) : serviceAssigneeService.syncMySkills(serviceIds)),
    onSuccess: (saved, sentIds) => {
      queryClient.setQueryData(['partner-my-skills', userId], saved);
      // The order list depends on the skills: only these services send this partner new orders.
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders', userId] });
      // The backend keeps only live sub-services; say so instead of claiming everything was saved.
      const skipped = new Set(sentIds).size - saved.length;
      if (skipped > 0) {
        void queryClient.invalidateQueries({ queryKey: ['partner-skill-services'] });
        toast.warning(`${translate('Saved')} ${saved.length} ${translate('service(s).')} ${skipped} ${translate('could not be saved because they were removed or turned off. Please check your list again.')}`);
        return;
      }
      if (!quiet) toast.success(`${translate('Saved: you will get new orders for')} ${saved.length} ${translate('service(s)')}`);
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save your services'));
    },
  });
}
