'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
<<<<<<< Updated upstream
      toast.success(`${specialist.name} আপনার টিমে যোগ হয়েছে।`);
=======
      toast.success(`${specialist.name} joined your team.`);
>>>>>>> Stashed changes
      onAdded?.();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
<<<<<<< Updated upstream
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'স্পেশালিস্ট যোগ করা যায়নি।');
=======
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'The specialist could not be added.');
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
      toast.success('স্পেশালিস্টকে টিম থেকে সরানো হয়েছে।');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'সরানো যায়নি।');
=======
      toast.success('The specialist was removed from the team.');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'It could not be removed.');
>>>>>>> Stashed changes
    },
  });
}
