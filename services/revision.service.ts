import { apiClient } from '@/lib/axios';

export interface CreateRevisionDto {
  orderId: string;
  issueDescription: string;
  attachedImages?: string[];
}

export const revisionService = {
  createRevision: async (dto: CreateRevisionDto) => {
    const response = await apiClient.post('/service-revision', dto);
    return response.data;
  },

  /** Counselor / admin: give one digital order more free revisions. It can only go up. */
  setAllowance: async (orderId: string, allowance: number, reason: string) => {
    const response = await apiClient.patch(`/service-revision/order/${orderId}/allowance`, { allowance, reason });
    return response.data;
  },

  postFeedback: async (id: string, continueWithPartner: boolean) => {
    const response = await apiClient.post(`/service-revision/${id}/feedback`, {
      continueWithPartner,
    });
    return response.data;
  },
};
