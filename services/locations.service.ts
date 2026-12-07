import { apiClient } from '@/lib/axios';
import { DistrictOption, DivisionOption, UpazilaOption } from '@/types/location.types';

export const locationsService = {
  getDivisions: async () => {
    const response = await apiClient.get<DivisionOption[]>('/locations/divisions');
    return response.data;
  },

  getDistricts: async () => {
    const response = await apiClient.get<DistrictOption[]>('/locations/districts');
    return response.data;
  },

  getUpazilas: async (districtId: number) => {
    const response = await apiClient.get<UpazilaOption[]>(`/locations/districts/${districtId}/upazilas`);
    return response.data;
  },
};
