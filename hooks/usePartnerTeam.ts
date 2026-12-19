'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { AddSpecialistRequest, partnerTeamService } from '@/services/partner-team.service';

/* Keys carry the signed-in user's id (AGENTS.md §7). */
export function usePartnerTeam(userId: string) {
  return useQuery({
    queryKey: ['partner-team', userId],
    queryFn: partnerTeamService.list,
  });
}

/** Adds a specialist to the partner's team; every list of the partner's specialists is read again. */
export function useAddTeamSpecialist(userId: string, onAdded?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AddSpecialistRequest) => partnerTeamService.add(body),
    onSuccess: (specialist) => {
      void queryClient.invalidateQueries({ queryKey: ['partner-team', userId] });
      // Every order's Assign Worker list shows the new specialist too.
      void queryClient.invalidateQueries({ queryKey: ['order-specialists', userId] });
      toast.success(`${specialist.name} ${translate('joined your team.')}`);
      onAdded?.();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('The specialist could not be added.'));
    },
  });
}

/** Removes a specialist from the partner's team; every list of the partner's specialists is read again. */
export function useRemoveTeamSpecialist(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (specialistProfileId: string) => partnerTeamService.remove(specialistProfileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['partner-team', userId] });
      void queryClient.invalidateQueries({ queryKey: ['order-specialists', userId] });
      toast.success(translate('The specialist was removed from the team.'));
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('It could not be removed.'));
    },
  });
}
