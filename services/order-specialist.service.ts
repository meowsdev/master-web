import { apiClient } from '@/lib/axios';

export interface OrderSpecialistOption {
  /** The specialist profile id the assign call is made with. */
  id: string;
  name: string | null;
  username: string | null;
  profilePhoto: string | null;
  /** false for a blocked or banned specialist, who cannot take work. */
  isActive: boolean;
  /** Jobs (accepted or in progress) this specialist already has. */
  activeJobs: number;
}

export interface OrderSpecialistList {
  currentSpecialistId: string | null;
  specialists: OrderSpecialistOption[];
}

/* The partner of the order (or an admin) picks one of the partner's own specialists. The backend repeats every check. */
export const orderSpecialistService = {
  list: async (orderId: string) => (await apiClient.get<OrderSpecialistList>(`/orders/${orderId}/specialist`)).data,

  set: async (orderId: string, specialistId: string | null) => (await apiClient.put<{ orderId: string; specialistId: string | null }>(`/orders/${orderId}/specialist`, { specialistId })).data,
};
