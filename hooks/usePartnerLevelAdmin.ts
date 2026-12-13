'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { partnerLevelingService } from '@/services/partner-leveling.service';
import type { LevelMetricKey, PartnerLevel } from '@/types/partner-earnings.types';

const errorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) ?? fallback;
};

/* Keys carry the staff member's user id (AGENTS.md §7), so a signed-out admin's lookups never reach the next one. */
export function useAdminPartnerLevel(adminId: string, partnerUserId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['admin-partner-level', adminId, partnerUserId],
    queryFn: () => partnerLevelingService.getPartnerLevel(partnerUserId),
    enabled,
  });
}

/** Admin: give this partner a level by hand. */
export function useSetPartnerLevel(adminId: string, partnerUserId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { level: PartnerLevel; isLocked: boolean; reason?: string }) => partnerLevelingService.setPartnerLevel(partnerUserId, body),
    onSuccess: (page) => {
      queryClient.setQueryData(['admin-partner-level', adminId, partnerUserId], page);
      // The level shows in the partner list, the member details and the stats too.
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, partnerUserId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      void queryClient.invalidateQueries({ queryKey: ['level-stats', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['level-partners', adminId] });
<<<<<<< Updated upstream
      toast.success('লেভেল সেভ হয়েছে');
    },
    onError: (error) => toast.error(errorMessage(error, 'লেভেল সেভ করা যায়নি')),
=======
      toast.success('The level was saved');
    },
    onError: (error) => toast.error(errorMessage(error, 'The level could not be saved')),
>>>>>>> Stashed changes
  });
}

/** Admin: change what one metric needs at each level. Every Level page uses the new targets. */
export function useSetLevelTargets(adminId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ metric, values }: { metric: LevelMetricKey; values: Record<'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED', number> }) =>
      partnerLevelingService.setTargets(metric, values),
    onSuccess: (table) => {
      queryClient.setQueryData(['level-targets', adminId], table);
      void queryClient.invalidateQueries({ queryKey: ['admin-partner-level', adminId] });
<<<<<<< Updated upstream
      toast.success('টার্গেট সেভ হয়েছে। পরবর্তী মূল্যায়নে নতুন টার্গেট দিয়ে লেভেল হিসাব হবে।');
    },
    onError: (error) => toast.error(errorMessage(error, 'টার্গেট সেভ করা যায়নি')),
=======
      toast.success('The target was saved. The next review works out levels against the new target.');
    },
    onError: (error) => toast.error(errorMessage(error, 'The target could not be saved')),
>>>>>>> Stashed changes
  });
}

/** The Levels tab: every partner with their level. */
export function useLevelPartners(adminId: string, enabled = true) {
  return useQuery({ queryKey: ['level-partners', adminId], queryFn: partnerLevelingService.listPartners, enabled });
}

/** The global targets table. */
export function useLevelTargets(adminId: string) {
  return useQuery({ queryKey: ['level-targets', adminId], queryFn: partnerLevelingService.getTargets });
}

/** Admin: the same level for many partners at once. */
export function useSetLevelForMany(adminId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: partnerLevelingService.setLevelForMany,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['level-partners', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['level-stats', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partner-level', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
<<<<<<< Updated upstream
      toast.success(`${result.updatedCount} জনের লেভেল সেভ হয়েছে`);
    },
    onError: (error) => toast.error(errorMessage(error, 'লেভেল সেভ করা যায়নি')),
=======
      toast.success(`Levels saved for ${result.updatedCount} partners`);
    },
    onError: (error) => toast.error(errorMessage(error, 'The level could not be saved')),
>>>>>>> Stashed changes
  });
}

export function useLevelStats(adminId: string, enabled: boolean) {
  return useQuery({ queryKey: ['level-stats', adminId], queryFn: partnerLevelingService.getStats, enabled });
}

/** Admin: work out every partner's level now. Locked levels stay. */
export function useRunLevelEvaluation(adminId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: partnerLevelingService.runEvaluation,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-partner-level', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['level-stats', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['level-partners', adminId] });
<<<<<<< Updated upstream
      toast.success(`লেভেল হিসাব হয়েছে: ${result.updatedCount} জনের লেভেল বদলেছে`);
    },
    onError: (error) => toast.error(errorMessage(error, 'লেভেল হিসাব করা যায়নি')),
=======
      toast.success(`Levels worked out: ${result.updatedCount} partners changed level`);
    },
    onError: (error) => toast.error(errorMessage(error, 'The levels could not be worked out')),
>>>>>>> Stashed changes
  });
}
