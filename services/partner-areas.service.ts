import { apiClient } from '@/lib/axios';

/** One upazila a partner takes orders in (the district is kept so offers can fall back to the whole district). */
export interface PartnerServiceArea {
  districtId: number;
  upazilaId: number;
}

export const partnerAreasService = {
  getMyAreas: async () => (await apiClient.get<PartnerServiceArea[]>('/partners/me/service-areas')).data,

  /** Replaces the whole set; the backend validates every district/upazila pair. */
  saveMyAreas: async (areas: PartnerServiceArea[]) =>
    (await apiClient.put<PartnerServiceArea[]>('/partners/me/service-areas', { areas })).data,
};
