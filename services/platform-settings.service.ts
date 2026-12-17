import { apiClient } from '@/lib/axios';

/** The admin's one rule for orders partners create for their own clients: charge or not, and the percent. */
export interface PartnerOrderCharge {
  enabled: boolean;
  /** Percent (10 = 10%). */
  rate: number;
}

export const platformSettingsService = {
  /** The global commission on orders from the platform (partners without their own rate, e.g. new ones). */
  getPlatformOrderCommission: async () => (await apiClient.get<{ rate: number }>('/admin/platform-settings/platform-order-commission')).data,
  setPlatformOrderCommission: async (rate: number) =>
    (await apiClient.patch<{ rate: number }>('/admin/platform-settings/platform-order-commission', { rate })).data,

  /** How much a partner may owe and still accept work, in taka (partners without a limit of their own). */
  getPartnerDueLimit: async () => (await apiClient.get<{ limit: number }>('/admin/platform-settings/partner-due-limit')).data,
  setPartnerDueLimit: async (limit: number) =>
    (await apiClient.patch<{ limit: number }>('/admin/platform-settings/partner-due-limit', { limit })).data,

  getPartnerOrderCharge: async () => (await apiClient.get<PartnerOrderCharge>('/admin/platform-settings/partner-order-charge')).data,
  setPartnerOrderCharge: async (setting: PartnerOrderCharge) =>
    (await apiClient.patch<PartnerOrderCharge>('/admin/platform-settings/partner-order-charge', setting)).data,
};
