import { apiClient } from '@/lib/axios';
import type { LevelMetricKey, LevelPartnerRow, LevelStats, LevelTargetTable, PartnerLevel, PartnerLevelProgress } from '@/types/partner-earnings.types';

/* Staff side of partner levels. A partner's own page is partnerWalletService.getLevel. */
export const partnerLevelingService = {
  /** A partner's Level page, as they see it (by their user id). */
  getPartnerLevel: async (userId: string) => (await apiClient.get<PartnerLevelProgress>(`/partner-leveling/partners/${userId}`)).data,

  /** Admin: give a partner a level by hand; locked, the monthly evaluation leaves it alone. */
  setPartnerLevel: async (userId: string, body: { level: PartnerLevel; isLocked: boolean; reason?: string }) =>
    (await apiClient.patch<PartnerLevelProgress>(`/partner-leveling/partners/${userId}/level`, body)).data,

  /** Admin: what one metric needs at Level 1, Level 2 and Top Rated. Returns the whole table. */
  setTargets: async (metric: LevelMetricKey, values: Record<'LEVEL_1' | 'LEVEL_2' | 'TOP_RATED', number>) =>
    (await apiClient.put<LevelTargetTable>('/partner-leveling/targets', { metric, ...values })).data,

  /** Admin: work out every partner's level now instead of waiting for the 1st. */
  runEvaluation: async () => (await apiClient.post<{ message: string; updatedCount: number }>('/partner-leveling/trigger')).data,

  /** Every partner with their level (the Levels tab). */
  listPartners: async () => (await apiClient.get<LevelPartnerRow[]>('/partner-leveling/partners')).data,

  /** Admin: the same level for many partners at once. */
  setLevelForMany: async (body: { userIds: string[]; level: PartnerLevel; isLocked: boolean; reason?: string }) =>
    (await apiClient.patch<{ updatedCount: number }>('/partner-leveling/partners/level', body)).data,

  /** Each level's six targets (one table for every partner). */
  getTargets: async () => (await apiClient.get<LevelTargetTable>('/partner-leveling/targets')).data,

  getStats: async () => (await apiClient.get<LevelStats>('/partner-leveling/stats')).data,
};
